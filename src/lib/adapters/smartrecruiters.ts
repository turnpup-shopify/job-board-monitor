import { Adapter, getJson, looksRemote, NormalizedJob } from "./types";

type SrPosting = {
  id: string;
  name: string;
  releasedDate?: string;
  location?: { city?: string; region?: string; country?: string; remote?: boolean; fullLocation?: string };
  department?: { label?: string };
};

const PAGE = 100;
const MAX_PAGES = 20;

// Public postings API, US postings only. Docs: developers.smartrecruiters.com/docs/posting-api
export const smartrecruiters: Adapter = async (key, fetchFn) => {
  const out: NormalizedJob[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await getJson<{ totalFound: number; content: SrPosting[] }>(
      `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(key)}/postings?country=us&limit=${PAGE}&offset=${page * PAGE}`,
      {},
      fetchFn,
    );
    for (const p of data.content || []) {
      const l = p.location || {};
      const location = l.fullLocation || [l.city, l.region, l.country?.toUpperCase()].filter(Boolean).join(", ") || null;
      out.push({
        externalId: p.id,
        title: p.name.trim(),
        department: p.department?.label ?? null,
        location,
        remote: !!l.remote || looksRemote(location),
        url: `https://jobs.smartrecruiters.com/${encodeURIComponent(key)}/${p.id}`,
        postedAt: p.releasedDate ? new Date(p.releasedDate) : null,
      });
    }
    if ((page + 1) * PAGE >= (data.totalFound || 0)) break;
  }
  return out;
};
