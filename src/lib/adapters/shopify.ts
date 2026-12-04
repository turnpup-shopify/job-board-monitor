import { Adapter, looksRemote, UA } from "./types";

type ShopifyRole = {
  id: string;
  title: string;
  description?: string;
  location?: string;
  locations?: string[];
  discipline?: string;
  href: string;
};

// Decodes React Router's turbo-stream payload: a flat array where objects are {"_<keyIndex>": valueIndex}
// and arrays are lists of value indexes. Negative indexes are undefined, null and similar sentinels.
// Typed values like dates come as ["D", ...] and are left as is.
export function decodeTurboStream(line: string): unknown {
  const flat = JSON.parse(line) as unknown[];
  const memo = new Map<number, unknown>();
  const hydrate = (i: number): unknown => {
    if (i < 0) return null;
    if (memo.has(i)) return memo.get(i);
    const v = flat[i];
    if (Array.isArray(v)) {
      if (typeof v[0] === "string") return v;
      const out: unknown[] = [];
      memo.set(i, out);
      for (const x of v) out.push(hydrate(x as number));
      return out;
    }
    if (v && typeof v === "object") {
      const out: Record<string, unknown> = {};
      memo.set(i, out);
      for (const [k, x] of Object.entries(v)) out[flat[Number(k.slice(1))] as string] = hydrate(x as number);
      return out;
    }
    return v;
  };
  return hydrate(0);
}

// shopify.com/careers is a custom site backed by a private Ashby board. Its React Router data route
// returns every open role (no posting dates). Key is the page path, normally "careers".
export const shopify: Adapter = async (key, fetchFn = fetch) => {
  const path = key || "careers";
  const res = await fetchFn(`https://www.shopify.com/${path}.data`, {
    headers: { "User-Agent": UA },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from www.shopify.com`);
  const root = decodeTurboStream((await res.text()).split("\n")[0]) as Record<string, { data?: { roles?: ShopifyRole[] } }>;
  const roles = root[`($locale)/${path}`]?.data?.roles;
  if (!Array.isArray(roles)) throw new Error("Shopify careers page changed: no roles list found");
  return roles.map((r) => {
    const location = r.locations?.join("; ") || r.location || null;
    return {
      externalId: r.id,
      title: r.title.trim(),
      department: r.discipline || null,
      location,
      remote: looksRemote(location),
      url: new URL(r.href, "https://www.shopify.com").toString(),
      descriptionSnippet: r.description || null,
      postedAt: null,
    };
  });
};
