// Seed list, from the Job Watch List Sheet and the Dec 3, 2026 ATS audit.
// adapterType "manual" = no automated source yet. It shows on the Sources page as "check by hand".

export type SeedCompany = {
  name: string;
  fitTier: "A" | "B" | "C";
  area: "LA" | "OC" | "Remote" | "Pacific NW" | "Bay Area" | "Other";
  category: string;
  adapterType: "greenhouse" | "lever" | "smartrecruiters" | "workday" | "shopify" | "manual";
  adapterKey?: string;
  careersUrl: string;
};

const gh = (key: string) => ({ adapterType: "greenhouse" as const, adapterKey: key });
const lever = (key: string) => ({ adapterType: "lever" as const, adapterKey: key });
const sr = (key: string) => ({ adapterType: "smartrecruiters" as const, adapterKey: key });
const wd = (tenant: string, pod: string, site: string) => ({
  adapterType: "workday" as const,
  adapterKey: `${tenant}|${pod}|${site}`,
});
const manual = { adapterType: "manual" as const };

export const SEED_COMPANIES: SeedCompany[] = [
  // Greenhouse
  { name: "Ruggable", fitTier: "A", area: "LA", category: "Home DTC", ...gh("ruggable"), careersUrl: "https://job-boards.greenhouse.io/ruggable" },
  { name: "Klaviyo", fitTier: "A", area: "Other", category: "Martech", ...gh("klaviyo"), careersUrl: "https://www.klaviyo.com/careers" },
  { name: "Reformation", fitTier: "B", area: "LA", category: "Apparel DTC", ...gh("reformation"), careersUrl: "https://www.thereformation.com/careers" },
  { name: "Honest Company", fitTier: "B", area: "LA", category: "Consumer DTC", ...gh("phxproduction"), careersUrl: "https://www.honest.com/careers" },
  { name: "Dollar Shave Club", fitTier: "B", area: "LA", category: "Consumer DTC", ...gh("dollarshaveclub"), careersUrl: "https://job-boards.greenhouse.io/dollarshaveclub" },
  { name: "Fashion Nova", fitTier: "B", area: "LA", category: "Apparel DTC", ...gh("fashionnova"), careersUrl: "https://www.fashionnova.com/pages/careers" },
  { name: "Thrive Market", fitTier: "B", area: "Remote", category: "Grocery DTC", ...gh("thrivemarket"), careersUrl: "https://thrivemarket.com/careers" },
  { name: "Airbnb", fitTier: "B", area: "Bay Area", category: "Tech", ...gh("airbnb"), careersUrl: "https://careers.airbnb.com" },
  { name: "Stripe", fitTier: "B", area: "Bay Area", category: "Fintech", ...gh("stripe"), careersUrl: "https://stripe.com/jobs" },
  { name: "Pinterest", fitTier: "B", area: "Bay Area", category: "Tech", ...gh("pinterest"), careersUrl: "https://www.pinterestcareers.com" },
  { name: "Riot Games", fitTier: "C", area: "LA", category: "Gaming", ...gh("riotgames"), careersUrl: "https://www.riotgames.com/en/work-with-us" },
  { name: "SpaceX", fitTier: "C", area: "LA", category: "Aerospace", ...gh("spacex"), careersUrl: "https://www.spacex.com/careers" },
  { name: "Anduril", fitTier: "C", area: "OC", category: "Defense tech", ...gh("andurilindustries"), careersUrl: "https://www.anduril.com/careers" },

  // Lever and SmartRecruiters
  { name: "Match Group", fitTier: "C", area: "LA", category: "Tech", ...lever("matchgroup"), careersUrl: "https://mtch.com/careers" },
  { name: "Hot Topic", fitTier: "C", area: "LA", category: "Retail", ...lever("hottopic"), careersUrl: "https://jobs.lever.co/hottopic" },
  { name: "Experian", fitTier: "B", area: "OC", category: "Fintech", ...sr("experian"), careersUrl: "https://jobs.experian.com" },

  // Custom career sites
  { name: "Shopify", fitTier: "A", area: "Remote", category: "Ecommerce platform", adapterType: "shopify", adapterKey: "careers", careersUrl: "https://www.shopify.com/careers" },

  // Workday
  { name: "Living Spaces", fitTier: "A", area: "LA", category: "Furniture retail", ...wd("livingspaces", "wd5", "ls"), careersUrl: "https://livingspaces.wd5.myworkdayjobs.com/ls" },
  { name: "Nike", fitTier: "A", area: "Pacific NW", category: "Footwear", ...wd("nike", "wd1", "nke"), careersUrl: "https://careers.nike.com" },
  { name: "Nordstrom", fitTier: "A", area: "Pacific NW", category: "Retail", ...wd("nordstrom", "wd501", "nordstrom_careers"), careersUrl: "https://careers.nordstrom.com" },
  { name: "Snap", fitTier: "B", area: "LA", category: "Big tech", ...wd("snapchat", "wd1", "snap"), careersUrl: "https://careers.snap.com" },
  { name: "Chipotle", fitTier: "B", area: "OC", category: "Restaurant", ...wd("chipotle", "wd5", "ChipotleCareers"), careersUrl: "https://jobs.chipotle.com" },
  { name: "Fabletics", fitTier: "B", area: "LA", category: "Apparel DTC", ...wd("fabletics", "wd1", "fabletics"), careersUrl: "https://fabletics.wd1.myworkdayjobs.com/fabletics" },
  { name: "Vans", fitTier: "B", area: "OC", category: "Footwear", ...wd("vfc", "wd5", "vfc_careers"), careersUrl: "https://www.vfc.com/careers" },
  { name: "Coca-Cola", fitTier: "C", area: "Other", category: "Beverage", ...wd("coke", "wd1", "coca-cola-careers"), careersUrl: "https://careers.coca-colacompany.com" },

  // Manual for now (custom sites, other ATS, unknown)
  { name: "Google", fitTier: "A", area: "LA", category: "Big tech", ...manual, careersUrl: "https://www.google.com/about/careers/applications/jobs/results" },
  { name: "Amazon", fitTier: "A", area: "OC", category: "Big tech", ...manual, careersUrl: "https://www.amazon.jobs/en/search" },
  { name: "TikTok", fitTier: "A", area: "LA", category: "Big tech", ...manual, careersUrl: "https://lifeattiktok.com/search" },
  { name: "Lulu and Georgia", fitTier: "A", area: "LA", category: "Home DTC", ...manual, careersUrl: "https://www.luluandgeorgia.com/pages/careers" },
  { name: "Lululemon", fitTier: "A", area: "Pacific NW", category: "Apparel", ...manual, careersUrl: "https://careers.lululemon.com" },
  { name: "Williams-Sonoma", fitTier: "A", area: "Bay Area", category: "Home retail", ...manual, careersUrl: "https://careers.williams-sonomainc.com" },
  { name: "Wayfair", fitTier: "A", area: "Other", category: "Home ecommerce", ...manual, careersUrl: "https://www.aboutwayfair.com/careers" },
  { name: "Apple", fitTier: "B", area: "OC", category: "Big tech", ...manual, careersUrl: "https://jobs.apple.com/en-us/search" },
  { name: "Meta", fitTier: "B", area: "LA", category: "Big tech", ...manual, careersUrl: "https://www.metacareers.com/jobs" },
  { name: "Disney", fitTier: "B", area: "LA", category: "Entertainment", ...manual, careersUrl: "https://jobs.disneycareers.com" },
  { name: "Rivian", fitTier: "B", area: "OC", category: "Auto and tech", ...manual, careersUrl: "https://careers.rivian.com" },
  { name: "Herbalife", fitTier: "B", area: "LA", category: "Supplements", ...manual, careersUrl: "https://careers-herbalife.icims.com/jobs" },
  { name: "Skims", fitTier: "B", area: "LA", category: "Apparel DTC", ...manual, careersUrl: "https://app.careerpuck.com/job-board/SKIMS" },
  { name: "Skechers", fitTier: "B", area: "LA", category: "Footwear", ...manual, careersUrl: "https://careers.skechers.com" },
  { name: "Boot Barn", fitTier: "B", area: "OC", category: "Retail", ...manual, careersUrl: "https://careers.bootbarn.com" },
  { name: "Taco Bell", fitTier: "B", area: "OC", category: "Restaurant", ...manual, careersUrl: "https://jobs.tacobell.com" },
  { name: "Oakley", fitTier: "B", area: "OC", category: "Eyewear", ...manual, careersUrl: "https://careers.essilorluxottica.com" },
  { name: "Pacsun", fitTier: "B", area: "OC", category: "Retail", ...manual, careersUrl: "https://recruiting2.ultipro.com/EDD1000EBLLC/JobBoard/6fb5a475-cea1-435e-89f4-fdc9d00253c1" },
  { name: "Starbucks", fitTier: "B", area: "Pacific NW", category: "Retail", ...manual, careersUrl: "https://careers.starbucks.com" },
  { name: "REI", fitTier: "B", area: "Pacific NW", category: "Retail", ...manual, careersUrl: "https://www.rei.jobs" },
  { name: "Adidas North America", fitTier: "B", area: "Pacific NW", category: "Footwear", ...manual, careersUrl: "https://careers.adidas-group.com" },
  { name: "Columbia Sportswear", fitTier: "B", area: "Pacific NW", category: "Apparel", ...manual, careersUrl: "https://www.columbia.com/careers" },
  { name: "RH", fitTier: "B", area: "Bay Area", category: "Home retail", ...manual, careersUrl: "https://rh.com/careers" },
  { name: "Crate & Barrel", fitTier: "B", area: "Other", category: "Home retail", ...manual, careersUrl: "https://www.crateandbarrel.com/careers" },
  { name: "Netflix", fitTier: "C", area: "LA", category: "Big tech", ...manual, careersUrl: "https://explore.jobs.netflix.net/careers" },
  { name: "Microsoft", fitTier: "C", area: "LA", category: "Big tech", ...manual, careersUrl: "https://careers.microsoft.com" },
  { name: "Activision Blizzard", fitTier: "C", area: "LA", category: "Gaming", ...manual, careersUrl: "https://careers.activisionblizzard.com" },
  { name: "Electronic Arts", fitTier: "C", area: "LA", category: "Gaming", ...manual, careersUrl: "https://jobs.ea.com" },
  { name: "Mattel", fitTier: "C", area: "LA", category: "Toys", ...manual, careersUrl: "https://corporate.mattel.com/careers" },
  { name: "Guess", fitTier: "C", area: "LA", category: "Apparel", ...manual, careersUrl: "https://careers.guess.com" },
  { name: "Capital Group", fitTier: "C", area: "LA", category: "Finance", ...manual, careersUrl: "https://careers.capitalgroup.com" },
  { name: "Broadcom", fitTier: "C", area: "OC", category: "Semiconductors", ...manual, careersUrl: "https://www.broadcom.com/company/careers" },
  { name: "Edwards Lifesciences", fitTier: "C", area: "OC", category: "Medtech", ...manual, careersUrl: "https://www.edwards.com/careers" },
  { name: "Tilly's", fitTier: "C", area: "OC", category: "Retail", ...manual, careersUrl: "https://www.tillys.com/careers" },
  { name: "In-N-Out", fitTier: "C", area: "OC", category: "Restaurant", ...manual, careersUrl: "https://www.in-n-out.com/employment" },
  { name: "Kia America", fitTier: "C", area: "OC", category: "Auto", ...manual, careersUrl: "https://careers-americas.kia.com/kus" },
  { name: "Mazda North America", fitTier: "C", area: "OC", category: "Auto", ...manual, careersUrl: "https://www.mazdausa.com/site/careers" },
  { name: "Hyundai Motor America", fitTier: "C", area: "OC", category: "Auto", ...manual, careersUrl: "https://www.hyundaiusa.com/us/en/careers" },
  { name: "Shimano North America", fitTier: "C", area: "OC", category: "Outdoor", ...manual, careersUrl: "https://www.shimano.com/en/careers/" },
  { name: "Kingston Technology", fitTier: "C", area: "OC", category: "Hardware", ...manual, careersUrl: "https://www.kingston.com/en/company/careers" },
  { name: "Hurley", fitTier: "C", area: "OC", category: "Surf apparel", ...manual, careersUrl: "https://www.hurley.com" },
  { name: "Volcom", fitTier: "C", area: "OC", category: "Surf apparel", ...manual, careersUrl: "https://www.volcom.com" },
  { name: "Rip Curl", fitTier: "C", area: "OC", category: "Surf apparel", ...manual, careersUrl: "https://jobs.dayforcehcm.com/en-AU/kmdbrands/RIPCURL" },
  { name: "Stance", fitTier: "C", area: "OC", category: "Apparel", ...manual, careersUrl: "https://www.stance.com" },
  { name: "Costco", fitTier: "C", area: "Pacific NW", category: "Retail", ...manual, careersUrl: "https://www.costco.com/jobs.html" },
  { name: "IKEA US", fitTier: "C", area: "Other", category: "Home retail", ...manual, careersUrl: "https://www.ikea.com/us/en/this-is-ikea/work-with-us/" },
];
