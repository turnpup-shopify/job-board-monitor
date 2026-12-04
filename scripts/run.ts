import "dotenv/config";
import { runAll, rescoreAll } from "../src/lib/run";

// npm run fetch                 all automated companies
// npm run fetch -- workday      one adapter type
// npm run rescore               rerun match rules over open jobs
async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === "rescore") {
    console.log(await rescoreAll());
    return;
  }
  const results = await runAll({ adapterType: arg });
  console.table(results.map((r) => ({ ...r, error: r.error?.slice(0, 60) })));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
