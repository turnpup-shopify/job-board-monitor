export type NormalizedJob = {
  externalId: string;
  title: string;
  department?: string | null;
  location?: string | null;
  remote: boolean;
  url: string;
  descriptionSnippet?: string | null;
  postedAt?: Date | null;
};

export type FetchFn = typeof fetch;

export type Adapter = (key: string, fetchFn?: FetchFn) => Promise<NormalizedJob[]>;

export const UA =
  "JobBoardMonitor/1.0 (personal job search; one request per board per day)";

export const SNIPPET_CHARS = 1500;

export function stripHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  const text = html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, SNIPPET_CHARS) || null;
}

export function looksRemote(...parts: (string | null | undefined)[]): boolean {
  return parts.some((p) => !!p && /\bremote\b/i.test(p));
}

export async function getJson<T>(url: string, init: RequestInit = {}, fetchFn: FetchFn = fetch): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchFn(url, {
        ...init,
        headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers || {}) },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status} from ${new URL(url).host}`);
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
      const type = res.headers.get("content-type") || "";
      if (!type.includes("json")) throw new Error(`Expected JSON from ${new URL(url).host}, got ${type || "unknown"}`);
      return (await res.json()) as T;
    } catch (e) {
      lastErr = e;
      if (e instanceof Error && /HTTP 4\d\d/.test(e.message) && !/HTTP 429/.test(e.message)) break;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}
