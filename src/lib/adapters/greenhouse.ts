import { Adapter, getJson, looksRemote } from "./types";

type GhJob = {
  id: number;
  title: string;
  absolute_url: string;
  updated_at?: string;
  first_published?: string;
  location?: { name?: string };
  departments?: { name: string }[];
};

// Public job board API. No auth. Docs: developers.greenhouse.io/job-board.html
export const greenhouse: Adapter = async (token, fetchFn) => {
  const data = await getJson<{ jobs: GhJob[] }>(
    `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs`,
    {},
    fetchFn,
  );
  return (data.jobs || []).map((j) => {
    const location = j.location?.name ?? null;
    const posted = j.first_published || j.updated_at;
    return {
      externalId: String(j.id),
      title: j.title.trim(),
      department: j.departments?.[0]?.name ?? null,
      location,
      remote: looksRemote(location, j.title),
      url: j.absolute_url,
      postedAt: posted ? new Date(posted) : null,
    };
  });
};
