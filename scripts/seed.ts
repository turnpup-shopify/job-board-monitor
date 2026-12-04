import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, companies } from "../src/db";
import { SEED_COMPANIES } from "../src/data/companies";

// Upserts the watch list by company name. Safe to rerun after editing src/data/companies.ts.
async function main() {
  const d = db();
  await d
    .insert(companies)
    .values(
      SEED_COMPANIES.map((c) => ({
        name: c.name,
        fitTier: c.fitTier,
        area: c.area,
        category: c.category,
        adapterType: c.adapterType,
        adapterKey: c.adapterKey ?? null,
        careersUrl: c.careersUrl,
        enabled: true,
      })),
    )
    .onConflictDoUpdate({
      target: companies.name,
      set: {
        fitTier: sql`excluded.fit_tier`,
        area: sql`excluded.area`,
        category: sql`excluded.category`,
        adapterType: sql`excluded.adapter_type`,
        adapterKey: sql`excluded.adapter_key`,
        careersUrl: sql`excluded.careers_url`,
      },
    });
  const auto = SEED_COMPANIES.filter((c) => c.adapterType !== "manual").length;
  console.log(`Seeded ${SEED_COMPANIES.length} companies (${auto} automated, ${SEED_COMPANIES.length - auto} manual).`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
  console.error(e);
  process.exit(1);
});
