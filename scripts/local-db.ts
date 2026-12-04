import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Creates the tables in a local embedded Postgres folder. Usage:
//   npx tsx scripts/local-db.ts ./.pglite
async function main() {
  const dir = process.argv[2] || "./.pglite";
  const pg = new PGlite(dir);
  for (const f of readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(`drizzle/${f}`, "utf8").replaceAll("--> statement-breakpoint", "");
    await pg.exec(sql);
    console.log(`applied ${f}`);
  }
  await pg.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
