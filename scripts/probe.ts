import { SEED_COMPANIES } from "../src/data/companies";
import { ADAPTERS } from "../src/lib/adapters";
import { matchJob, ROLE_FAMILY_LABELS } from "../src/lib/match";

// No database needed. Fetches every automated board, runs the match rules, and prints
// what would show on the dashboard. Good for checking adapters and tuning rules.
//   npm run probe               all automated companies
//   npm run probe -- greenhouse one adapter type
async function main() {
  const only = process.argv[2];
  const list = SEED_COMPANIES.filter((c) => c.adapterType !== "manual" && (!only || c.adapterType === only));
  let total = 0;
  for (const c of list) {
    try {
      const found = await ADAPTERS[c.adapterType](c.adapterKey!);
      const matched = found
        .map((j) => ({ j, m: matchJob({ ...j, fitTier: c.fitTier, category: c.category }) }))
        .filter((x) => x.m.matched);
      total += matched.length;
      console.log(`\n${c.name} [${c.adapterType}] ${found.length} jobs, ${matched.length} matches`);
      for (const { j, m } of matched.slice(0, 8)) {
        if (!m.matched) continue;
        console.log(`  ${String(m.score).padStart(3)}  ${j.title}  |  ${j.location ?? ""}  |  ${ROLE_FAMILY_LABELS[m.roleFamily]}`);
      }
    } catch (e) {
      console.log(`\n${c.name} [${c.adapterType}] ERROR ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`\nTotal matches: ${total}`);
}

main();
