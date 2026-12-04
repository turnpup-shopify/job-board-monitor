import { Adapter, getJson, looksRemote, SNIPPET_CHARS } from "./types";

type LeverPosting = {
  id: string;
  text: string;
  hostedUrl: string;
  createdAt?: number;
  workplaceType?: string;
  descriptionPlain?: string;
  categories?: { location?: string; team?: string; department?: string; allLocations?: string[] };
};

// Public postings API. No auth. Docs: github.com/lever/postings-api
export const lever: Adapter = async (key, fetchFn) => {
  const data = await getJson<LeverPosting[]>(
    `https://api.lever.co/v0/postings/${encodeURIComponent(key)}?mode=json`,
    {},
    fetchFn,
  );
  return (data || []).map((p) => {
    const location = p.categories?.allLocations?.join("; ") || p.categories?.location || null;
    return {
      externalId: p.id,
      title: p.text.trim(),
      department: p.categories?.department || p.categories?.team || null,
      location,
      remote: p.workplaceType === "remote" || looksRemote(location),
      url: p.hostedUrl,
      descriptionSnippet: p.descriptionPlain?.slice(0, SNIPPET_CHARS) ?? null,
      postedAt: p.createdAt ? new Date(p.createdAt) : null,
    };
  });
};
