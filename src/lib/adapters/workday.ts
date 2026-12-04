import { Adapter, FetchFn, getJson, looksRemote, NormalizedJob, stripHtml } from "./types";

type WdPosting = {
  title?: string;
  externalPath?: string;
  locationsText?: string;
  postedOn?: string;
  bulletFields?: string[];
};

// Workday careers sites call this JSON endpoint themselves. It is undocumented, so it can
// change, and Workday rate limits some cloud IPs. Big tenants list thousands of jobs, so we
// only pull the searches that can surface senior commerce roles instead of every posting.
export const WORKDAY_SEARCHES = [
  "vice president",
  "director",
  "head of",
  "general manager",
  "ecommerce",
  "digital",
  "product",
  "chief",
];

const PAGE = 20;
const MAX_PAGES_PER_SEARCH = 5;

export function parseWorkdayKey(key: string) {
  const [tenant, pod, site] = key.split("|");
  if (!tenant || !pod || !site) throw new Error(`Bad Workday key "${key}". Use tenant|wd5|site`);
  return { tenant, pod, site, base: `https://${tenant}.${pod}.myworkdayjobs.com` };
}

// "Posted Today", "Posted Yesterday", "Posted 3 Days Ago", "Posted 30+ Days Ago"
export function parsePostedOn(text: string | undefined, now = new Date()): Date | null {
  if (!text) return null;
  const t = text.toLowerCase();
  const day = 86_400_000;
  if (t.includes("today")) return now;
  if (t.includes("yesterday")) return new Date(now.getTime() - day);
  const m = t.match(/(\d+)\+?\s+days?/);
  if (m) return new Date(now.getTime() - Number(m[1]) * day);
  return null;
}

export function normalizeWorkday(base: string, site: string, p: Required<Pick<WdPosting, "title" | "externalPath">> & WdPosting): NormalizedJob {
  const id = p.bulletFields?.find((b) => /^[A-Z]{1,4}[-_]?\d|^\d{4,}/.test(b)) || p.externalPath;
  return {
    externalId: id,
    title: p.title.trim(),
    location: p.locationsText ?? null,
    remote: looksRemote(p.locationsText, p.title),
    url: `${base}/${site}${p.externalPath}`,
    postedAt: parsePostedOn(p.postedOn),
  };
}

export async function workdaySearch(key: string, searchText: string, fetchFn?: FetchFn) {
  const { tenant, site, base } = parseWorkdayKey(key);
  const out: NormalizedJob[] = [];
  for (let page = 0; page < MAX_PAGES_PER_SEARCH; page++) {
    const data = await getJson<{ total: number; jobPostings: WdPosting[] }>(
      `${base}/wday/cxs/${tenant}/${site}/jobs`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept-Language": "en-US" },
        body: JSON.stringify({ appliedFacets: {}, limit: PAGE, offset: page * PAGE, searchText }),
      },
      fetchFn,
    );
    const postings = data.jobPostings || [];
    // Workday sometimes returns a stub with only bulletFields (no title or link). Skip those.
    for (const p of postings) if (p.title && p.externalPath) out.push(normalizeWorkday(base, site, { ...p, title: p.title, externalPath: p.externalPath }));
    if (postings.length < PAGE || (page + 1) * PAGE >= (data.total || 0)) break;
    await new Promise((r) => setTimeout(r, 400));
  }
  return out;
}

// Workday shows "3 Locations" instead of the places. For senior titles only, open the
// posting to get the real locations and a description snippet. Keeps requests low.
const SENIOR_TITLE = /\b(chief|vp|svp|evp|vice president|director|head of|general manager|gm|senior manager)\b/i;
const MAX_DETAILS = 40;

type WdDetail = {
  jobPostingInfo?: {
    location?: string;
    additionalLocations?: string[];
    jobDescription?: string;
    startDate?: string;
    remoteType?: string;
  };
};

export async function enrichWorkday(key: string, jobs: NormalizedJob[], fetchFn?: FetchFn) {
  const { tenant, site, base } = parseWorkdayKey(key);
  const targets = jobs
    .filter((j) => /^\s*\d+\s+locations?\s*$/i.test(j.location || "") && SENIOR_TITLE.test(j.title))
    .slice(0, MAX_DETAILS);
  for (const j of targets) {
    const path = j.url.slice(`${base}/${site}`.length);
    try {
      const d = await getJson<WdDetail>(`${base}/wday/cxs/${tenant}/${site}${path}`, {}, fetchFn);
      const info = d.jobPostingInfo;
      if (!info) continue;
      const locs = [info.location, ...(info.additionalLocations || [])].filter(Boolean);
      if (locs.length) j.location = locs.join("; ");
      j.remote = j.remote || looksRemote(j.location, info.remoteType);
      j.descriptionSnippet = stripHtml(info.jobDescription);
      if (info.startDate) j.postedAt = new Date(info.startDate);
    } catch {
      // Keep "N Locations". The matcher scores it lower instead of dropping it.
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return jobs;
}

export const workday: Adapter = async (key, fetchFn) => {
  const seen = new Map<string, NormalizedJob>();
  for (const q of WORKDAY_SEARCHES) {
    for (const j of await workdaySearch(key, q, fetchFn)) seen.set(j.externalId, j);
  }
  return enrichWorkday(key, [...seen.values()], fetchFn);
};
