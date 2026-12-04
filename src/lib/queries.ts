import { and, desc, eq, gte, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, companies, jobs, jobMatches, jobActions, runs } from "@/db";

export type Filters = {
  view?: "new" | "week" | "all";
  family?: string;
  tier?: string;
  area?: string; // la_oc | remote
  minScore?: number;
  q?: string;
  showHidden?: boolean;
};

const DAY = 86_400_000;

export async function listMatches(f: Filters, limit = 200) {
  const d = db();
  const where: (SQL | undefined)[] = [isNull(jobs.closedAt)];
  if (f.view === "new" || !f.view) where.push(gte(jobs.firstSeenAt, new Date(Date.now() - DAY)));
  if (f.view === "week") where.push(gte(jobs.firstSeenAt, new Date(Date.now() - 7 * DAY)));
  if (f.family) where.push(eq(jobMatches.roleFamily, f.family));
  if (f.tier) where.push(eq(companies.fitTier, f.tier));
  if (f.area) where.push(eq(jobMatches.locationBucket, f.area));
  if (f.minScore) where.push(gte(jobMatches.score, f.minScore));
  if (f.q) where.push(or(ilike(jobs.title, `%${f.q}%`), ilike(companies.name, `%${f.q}%`)));
  if (!f.showHidden) {
    where.push(or(isNull(jobActions.status), sql`${jobActions.status} not in ('hidden','not_a_fit')`));
  }
  return d
    .select({
      jobId: jobs.id,
      title: jobs.title,
      url: jobs.url,
      location: jobs.location,
      postedAt: jobs.postedAt,
      firstSeenAt: jobs.firstSeenAt,
      company: companies.name,
      fitTier: companies.fitTier,
      roleFamily: jobMatches.roleFamily,
      seniority: jobMatches.seniority,
      locationBucket: jobMatches.locationBucket,
      score: jobMatches.score,
      aiReason: jobMatches.aiReason,
      status: jobActions.status,
    })
    .from(jobMatches)
    .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .leftJoin(jobActions, eq(jobActions.jobId, jobs.id))
    .where(and(...where))
    .orderBy(desc(jobMatches.score), desc(jobs.firstSeenAt))
    .limit(limit);
}

export type MatchRow = Awaited<ReturnType<typeof listMatches>>[number];

export async function stats() {
  const d = db();
  const now = Date.now();
  const [row] = await d
    .select({
      newToday: sql<number>`count(*) filter (where ${jobs.firstSeenAt} >= ${new Date(now - DAY)} and ${jobs.closedAt} is null)`,
      newWeek: sql<number>`count(*) filter (where ${jobs.firstSeenAt} >= ${new Date(now - 7 * DAY)} and ${jobs.closedAt} is null)`,
      saved: sql<number>`count(*) filter (where ${jobActions.status} = 'saved')`,
      applied: sql<number>`count(*) filter (where ${jobActions.status} in ('applied','interviewing'))`,
    })
    .from(jobMatches)
    .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
    .leftJoin(jobActions, eq(jobActions.jobId, jobs.id));
  const health = await sourceHealth();
  const automated = health.filter((h) => h.adapterType !== "manual" && h.enabled);
  const failing = automated.filter((h) => h.lastStatus && h.lastStatus !== "ok");
  return {
    newToday: Number(row?.newToday ?? 0),
    newWeek: Number(row?.newWeek ?? 0),
    saved: Number(row?.saved ?? 0),
    applied: Number(row?.applied ?? 0),
    sourcesOk: automated.length - failing.length,
    sourcesTotal: automated.length,
  };
}

export async function sourceHealth() {
  const d = db();
  const latest = d
    .selectDistinctOn([runs.companyId], {
      companyId: runs.companyId,
      status: runs.status,
      startedAt: runs.startedAt,
      jobsFound: runs.jobsFound,
      newMatches: runs.newMatches,
      error: runs.error,
    })
    .from(runs)
    .orderBy(runs.companyId, desc(runs.startedAt))
    .as("latest");
  const openMatches = d
    .select({ companyId: jobs.companyId, n: sql<number>`count(*)`.as("n") })
    .from(jobMatches)
    .innerJoin(jobs, eq(jobMatches.jobId, jobs.id))
    .where(isNull(jobs.closedAt))
    .groupBy(jobs.companyId)
    .as("open_matches");
  const rows = await d
    .select({
      id: companies.id,
      name: companies.name,
      fitTier: companies.fitTier,
      area: companies.area,
      adapterType: companies.adapterType,
      careersUrl: companies.careersUrl,
      enabled: companies.enabled,
      lastStatus: latest.status,
      lastRunAt: latest.startedAt,
      jobsFound: latest.jobsFound,
      error: latest.error,
      openMatches: openMatches.n,
    })
    .from(companies)
    .leftJoin(latest, eq(latest.companyId, companies.id))
    .leftJoin(openMatches, eq(openMatches.companyId, companies.id))
    .orderBy(companies.fitTier, companies.name);
  return rows.map((r) => ({ ...r, openMatches: Number(r.openMatches ?? 0) }));
}

export async function pipeline() {
  const d = db();
  return d
    .select({
      jobId: jobs.id,
      title: jobs.title,
      url: jobs.url,
      company: companies.name,
      closedAt: jobs.closedAt,
      status: jobActions.status,
      note: jobActions.note,
      updatedAt: jobActions.updatedAt,
      score: jobMatches.score,
    })
    .from(jobActions)
    .innerJoin(jobs, eq(jobActions.jobId, jobs.id))
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .leftJoin(jobMatches, eq(jobMatches.jobId, jobs.id))
    .where(sql`${jobActions.status} in ('saved','applied','interviewing','not_a_fit')`)
    .orderBy(desc(jobActions.updatedAt));
}
