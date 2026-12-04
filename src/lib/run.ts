import { and, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { db, companies, jobs, jobMatches, runs, type Company } from "@/db";
import { ADAPTERS, type NormalizedJob } from "./adapters";
import { matchJob } from "./match";

export type CompanyRunResult = {
  company: string;
  status: "ok" | "suspect" | "error" | "skipped";
  jobsFound: number;
  newJobs: number;
  newMatches: number;
  error?: string;
};

const CHUNK = 400;

function chunks<T>(arr: T[], n = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

// Zero jobs from a board that usually has 10+ is treated as a broken adapter, not a quiet day.
export function isSuspect(found: number, lastCount: number | null): boolean {
  return found === 0 && (lastCount ?? 0) >= 10;
}

export async function runCompany(c: Company): Promise<CompanyRunResult> {
  const d = db();
  const adapter = ADAPTERS[c.adapterType];
  if (!adapter || !c.adapterKey || !c.enabled) {
    return { company: c.name, status: "skipped", jobsFound: 0, newJobs: 0, newMatches: 0 };
  }

  const startedAt = new Date();
  const [run] = await d
    .insert(runs)
    .values({ companyId: c.id, startedAt, status: "error" })
    .returning({ id: runs.id });

  try {
    const fetched = await adapter(c.adapterKey);
    // Dedupe inside one fetch
    const byId = new Map<string, NormalizedJob>();
    for (const j of fetched) byId.set(j.externalId, j);
    const found = [...byId.values()];

    if (isSuspect(found.length, c.lastJobCount)) {
      await d
        .update(runs)
        .set({ status: "suspect", finishedAt: new Date(), error: `0 jobs, usually ${c.lastJobCount}` })
        .where(eq(runs.id, run.id));
      return { company: c.name, status: "suspect", jobsFound: 0, newJobs: 0, newMatches: 0, error: "0 jobs returned" };
    }

    // Which of these do we already have?
    const existing = new Set<string>();
    for (const part of chunks(found.map((j) => j.externalId))) {
      const rows = await d
        .select({ externalId: jobs.externalId })
        .from(jobs)
        .where(and(eq(jobs.companyId, c.id), inArray(jobs.externalId, part)));
      rows.forEach((r) => existing.add(r.externalId));
    }

    // Upsert everything we saw. Reopen anything that had been marked closed.
    // On a company's first run, backdate first_seen to the posting date so the whole
    // backlog doesn't land in "New today".
    const now = new Date();
    const firstRun = c.lastJobCount === null;
    for (const part of chunks(found)) {
      await d
        .insert(jobs)
        .values(
          part.map((j) => ({
            companyId: c.id,
            externalId: j.externalId,
            title: j.title,
            department: j.department ?? null,
            location: j.location ?? null,
            remote: j.remote,
            url: j.url,
            descriptionSnippet: j.descriptionSnippet ?? null,
            postedAt: j.postedAt ?? null,
            firstSeenAt: firstRun && j.postedAt && j.postedAt < now ? j.postedAt : now,
            lastSeenAt: now,
          })),
        )
        .onConflictDoUpdate({
          target: [jobs.companyId, jobs.externalId],
          set: {
            title: sql`excluded.title`,
            location: sql`excluded.location`,
            remote: sql`excluded.remote`,
            url: sql`excluded.url`,
            lastSeenAt: now,
            missedRuns: 0,
            closedAt: null,
          },
        });
    }

    // Jobs we didn't see this run: count a miss, close after 2 misses in a row.
    await d
      .update(jobs)
      .set({
        missedRuns: sql`${jobs.missedRuns} + 1`,
        closedAt: sql`case when ${jobs.missedRuns} + 1 >= 2 then now() else null end`,
      })
      .where(and(eq(jobs.companyId, c.id), isNull(jobs.closedAt), lt(jobs.lastSeenAt, startedAt)));

    // Score only the new jobs
    const newIds = found.filter((j) => !existing.has(j.externalId)).map((j) => j.externalId);
    let newMatches = 0;
    for (const part of chunks(newIds)) {
      const rows = await d
        .select()
        .from(jobs)
        .where(and(eq(jobs.companyId, c.id), inArray(jobs.externalId, part)));
      const matches = rows
        .map((r) => ({ r, m: matchJob({ ...r, fitTier: c.fitTier, category: c.category }) }))
        .filter((x) => x.m.matched);
      if (matches.length) {
        await d
          .insert(jobMatches)
          .values(
            matches.map(({ r, m }) => {
              if (!m.matched) throw new Error("unreachable");
              return {
                jobId: r.id,
                roleFamily: m.roleFamily,
                seniority: m.seniority,
                locationBucket: m.locationBucket,
                score: m.score,
              };
            }),
          )
          .onConflictDoNothing();
        newMatches += matches.length;
      }
    }

    await d.update(companies).set({ lastJobCount: found.length }).where(eq(companies.id, c.id));
    await d
      .update(runs)
      .set({ status: "ok", finishedAt: new Date(), jobsFound: found.length, newJobs: newIds.length, newMatches })
      .where(eq(runs.id, run.id));
    return { company: c.name, status: "ok", jobsFound: found.length, newJobs: newIds.length, newMatches };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await d.update(runs).set({ status: "error", finishedAt: new Date(), error: msg.slice(0, 500) }).where(eq(runs.id, run.id));
    return { company: c.name, status: "error", jobsFound: 0, newJobs: 0, newMatches: 0, error: msg };
  }
}

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
        await new Promise((r) => setTimeout(r, 300 + Math.random() * 700));
      }
    }),
  );
  return out;
}

export async function runAll(opts: { companyId?: number; adapterType?: string } = {}) {
  const d = db();
  let list = await d.select().from(companies).where(eq(companies.enabled, true));
  list = list.filter((c) => c.adapterType !== "manual");
  if (opts.companyId) list = list.filter((c) => c.id === opts.companyId);
  if (opts.adapterType) list = list.filter((c) => c.adapterType === opts.adapterType);
  // Workday is slow and rate limited, so it runs one at a time.
  const workdays = list.filter((c) => c.adapterType === "workday");
  const others = list.filter((c) => c.adapterType !== "workday");
  const [a, b] = await Promise.all([pool(others, 4, runCompany), pool(workdays, 1, runCompany)]);
  return [...a, ...b];
}

// Re-run the matching rules over every open job. Use after editing match.ts.
export async function rescoreAll() {
  const d = db();
  const rows = await d
    .select({ job: jobs, fitTier: companies.fitTier, category: companies.category })
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(isNull(jobs.closedAt));
  let kept = 0;
  for (const part of chunks(rows)) {
    const ids = part.map((r) => r.job.id);
    await d.delete(jobMatches).where(inArray(jobMatches.jobId, ids));
    const values = part.flatMap(({ job, fitTier, category }) => {
      const m = matchJob({ ...job, fitTier, category });
      return m.matched
        ? [{ jobId: job.id, roleFamily: m.roleFamily, seniority: m.seniority, locationBucket: m.locationBucket, score: m.score, matchedAt: job.firstSeenAt }]
        : [];
    });
    if (values.length) await d.insert(jobMatches).values(values);
    kept += values.length;
  }
  return { checked: rows.length, matched: kept };
}
