// Filters and scoring from the spec. Pure functions so they can be tested and rerun
// over every stored job when a rule changes (npm run rescore).

export type RoleFamily =
  | "dtc_ecommerce"
  | "gm_business"
  | "commerce_product"
  | "industry_sales"
  | "partnerships"
  | "merchant_success"
  | "product_marketing"
  | "ai_commerce"
  | "merchandising";

export type Seniority = "exec" | "vp" | "director" | "senior_manager";
export type LocationBucket = "la_oc" | "remote" | "multiple";

export const ROLE_FAMILY_LABELS: Record<RoleFamily, string> = {
  dtc_ecommerce: "DTC and ecommerce",
  gm_business: "GM and business",
  commerce_product: "Commerce product",
  industry_sales: "Industry and vertical",
  partnerships: "Partnerships and BD",
  merchant_success: "Merchant success",
  product_marketing: "Product marketing",
  ai_commerce: "AI commerce",
  merchandising: "Merchandising and buying",
};

export const SENIORITY_LABELS: Record<Seniority, string> = {
  exec: "C level",
  vp: "VP",
  director: "Director",
  senior_manager: "Senior manager",
};

export type MatchInput = {
  title: string;
  department?: string | null;
  location?: string | null;
  remote: boolean;
  fitTier: string;
  category: string;
};

export type MatchResult =
  | { matched: false; reason: string }
  | {
      matched: true;
      roleFamily: RoleFamily;
      seniority: Seniority;
      locationBucket: LocationBucket;
      score: number;
    };

const LA_OC_PLACES = [
  "los angeles", "santa monica", "culver city", "playa vista", "venice", "marina del rey", "el segundo",
  "manhattan beach", "hawthorne", "gardena", "vernon", "burbank", "glendale", "pasadena", "hollywood",
  "west hollywood", "beverly hills", "century city", "inglewood", "torrance", "long beach", "carson",
  "la mirada", "city of industry", "irvine", "costa mesa", "newport beach", "santa ana", "anaheim",
  "huntington beach", "fountain valley", "tustin", "lake forest", "foothill ranch", "aliso viejo",
  "mission viejo", "laguna", "san clemente", "dana point", "orange county", "orange, ca", "brea",
  "fullerton", "cypress", "seal beach", "westminster", "garden grove", "rancho santa margarita",
  "la, ca", "socal", "southern california",
];

const NON_US = /\b(canada|toronto|vancouver|london|uk|united kingdom|ireland|dublin|germany|berlin|france|paris|india|bangalore|bengaluru|singapore|japan|tokyo|australia|sydney|mexico|brazil|netherlands|amsterdam|spain|poland|philippines|hong kong|luxembourg|anz|emea|apac|latam)\b/i;

export function locationBucket(location: string | null | undefined, remote: boolean): LocationBucket | null {
  const raw = location || "";
  const loc = raw.toLowerCase();
  if (LA_OC_PLACES.some((p) => loc.includes(p)) || /\bLA\b/.test(raw)) return "la_oc";
  if (/^\s*(us|usa|united states( of america)?)\s*$/i.test(raw)) return "remote";
  if (/^\s*\d+\s+locations?\s*$/i.test(loc)) return "multiple";
  if (remote || /\bremote\b/.test(loc)) {
    if (NON_US.test(loc) && !/\b(us|usa|united states|u\.s\.)\b/i.test(loc)) return null;
    return "remote";
  }
  return null;
}

// Exclusions win over seniority. "Associate Director" and "Associate Vice President" stay in.
const EXCLUDE = [
  /\b(engineer|engineering|developer|devops|sre)\b/i,
  /\b(designer|design)\b/i,
  /\b(recruiter|recruiting|talent acquisition)\b/i,
  /\b(intern|internship|apprentice)\b/i,
  /\bassociate\b(?!\s+(director|vice president|general manager))/i,
  /\b(coordinator|specialist|analyst|assistant|technician|scientist|researcher)\b/i,
  /\b(counsel|attorney|paralegal|accountant|accounting|tax|audit|payroll)\b/i,
  /\b(nurse|driver|cashier|crew|warehouse|fulfillment center|store manager|restaurant|field leader)\b/i,
  /\b(art director|creative director|editorial|copywriter|copy)\b/i,
  /\b(production|manufacturing|machine learning|compensation)\b/i,
];

export function excludedReason(title: string): string | null {
  for (const re of EXCLUDE) {
    const m = title.match(re);
    if (m) return `excluded word "${m[0]}"`;
  }
  return null;
}

export function seniorityOf(title: string, category: string): Seniority | null {
  const t = title.toLowerCase();
  if (/\b(chief|c[edmop]o)\b/.test(t) && !/\bchief of staff\b/.test(t)) return "exec";
  if (/\b(s?vp|evp|vice president)\b/.test(t)) return "vp";
  if (/\b(director|head of|group product manager|principal product manager)\b/.test(t)) return "director";
  // A bare "General Manager" is usually a store or restaurant GM. Keep it only with a qualifier.
  if (/\b(general manager|gm)\b/.test(t) && /\b(digital|ecommerce|e-commerce|dtc|direct|business|brand|category|online|product|commerce|division|marketplace)\b/.test(t)) {
    return "director";
  }
  if (/\bchief of staff\b/.test(t)) return "director";
  if (/^big tech$/i.test(category) && /\bsenior manager\b/.test(t)) return "senior_manager";
  return null;
}

const FAMILY_RULES: [RoleFamily, RegExp][] = [
  ["ai_commerce", /\b(agentic|ai shopping|conversational commerce|(ai|agent)\w*\s+(commerce|shopping))\b/i],
  ["commerce_product", /\bproduct\b.*\b(commerce|checkout|shopping|merchant|marketplace|payments?|cart|catalog|storefront)\b|\b(commerce|checkout|shopping|merchant|marketplace|payments?|storefront)\b.*\bproduct\b/i],
  ["dtc_ecommerce", /\b(e-?commerce|digital commerce|dtc|d2c|direct[- ]to[- ]consumer|omni-?channel|online store|digital experience|site experience|conversion|digital (sales|retail|channel|business)|amazon|marketplaces?|retail media|head of growth|growth (marketing|lead|director|officer)|(vp|vice president|director),? (of )?growth|paid acquisition|performance marketing|retention|lifecycle|crm)\b/i],
  ["industry_sales", /\b(industry (head|lead|director|manager)|vertical lead|client partner|category lead|(retail|cpg|consumer goods|commerce)\b.*\b(sales|partner|lead|vertical)|director of sales|sales director|head of ([\w-]+ ){0,3}sales|(vp|vice president),? (of )?sales)\b/i],
  ["partnerships", /\b(partnerships?|business development|ecosystem|alliances?)\b/i],
  ["merchant_success", /\b(merchant success|enterprise accounts?|strategic accounts?|account management|customer success)\b/i],
  ["product_marketing", /\b(product marketing|go[- ]to[- ]market|gtm)\b/i],
  ["gm_business", /\b(general manager|gm|business lead|strategy\s*(&|and)\s*operations|bizops|business operations|chief of staff|strategy)\b/i],
  ["merchandising", /\b(merchandising|merchandise planning|buying|buyer|assortment)\b/i],
];

export function roleFamilyOf(title: string, department?: string | null): RoleFamily | null {
  for (const [fam, re] of FAMILY_RULES) if (re.test(title)) return fam;
  // Department only breaks ties for generic titles like "Director" or "Vice President"
  if (department) for (const [fam, re] of FAMILY_RULES) if (re.test(department)) return fam;
  return null;
}

const TIER_POINTS: Record<string, number> = { A: 30, B: 20, C: 10 };
const FAMILY_POINTS: Record<RoleFamily, number> = {
  dtc_ecommerce: 30,
  gm_business: 30,
  commerce_product: 30,
  industry_sales: 20,
  partnerships: 20,
  ai_commerce: 20,
  merchant_success: 10,
  product_marketing: 10,
  merchandising: 10,
};
const SENIORITY_POINTS: Record<Seniority, number> = { exec: 25, vp: 25, director: 20, senior_manager: 15 };
const LOCATION_POINTS: Record<LocationBucket, number> = { la_oc: 15, remote: 10, multiple: 5 };

// Evergreen openings that hire at every level, so the title carries no seniority.
// Shopify posts its PM hiring as a single "Product Management" listing. Scored as director level.
const GENERAL_OPENINGS: [RegExp, RoleFamily][] = [[/^\s*product management\s*$/i, "commerce_product"]];

export function matchJob(j: MatchInput): MatchResult {
  const loc = locationBucket(j.location, j.remote);
  if (!loc) return { matched: false, reason: "location" };
  const ex = excludedReason(j.title);
  if (ex) return { matched: false, reason: ex };
  const general = GENERAL_OPENINGS.find(([re]) => re.test(j.title));
  if (general) {
    const score = (TIER_POINTS[j.fitTier] ?? 10) + FAMILY_POINTS[general[1]] + SENIORITY_POINTS.director + LOCATION_POINTS[loc];
    return { matched: true, roleFamily: general[1], seniority: "director", locationBucket: loc, score: Math.min(100, score) };
  }
  const seniority = seniorityOf(j.title, j.category);
  if (!seniority) return { matched: false, reason: "seniority" };
  const roleFamily = roleFamilyOf(j.title, j.department);
  if (!roleFamily) return { matched: false, reason: "role family" };
  const score =
    (TIER_POINTS[j.fitTier] ?? 10) + FAMILY_POINTS[roleFamily] + SENIORITY_POINTS[seniority] + LOCATION_POINTS[loc];
  return { matched: true, roleFamily, seniority, locationBucket: loc, score: Math.min(100, score) };
}
