# Job Board Monitor

Reads the job boards of the companies on the Job Watch List once a day, keeps the senior commerce, DTC, GM, business and product roles in LA, OC or US remote, scores them, and shows them on a private dashboard with a short email digest.

Built from the spec "Job Board Monitor: App Spec" (v1 scope).

## What it covers today

| Source | Companies | How |
| --- | --- | --- |
| Greenhouse | 13 | Public job board API |
| Lever | 2 | Public postings API |
| SmartRecruiters | 1 | Public postings API |
| Workday | 8 | The JSON endpoint Workday career sites use. Undocumented and rate limited |
| Manual | 47 | Listed on the Sources page with a link to check by hand |

Company list and adapter keys live in `src/data/companies.ts`.

## Set up (about 15 minutes)

1. **Import to Vercel.** New Project, pick this repo. Framework is detected as Next.js.
2. **Add Neon.** In the project, Storage, Create Database, Neon. This sets `DATABASE_URL`.
3. **Add the other env vars** from `.env.example`: `DASHBOARD_PASSWORD`, `CRON_SECRET`, and for email `RESEND_API_KEY`, `DIGEST_TO`, `APP_URL`.
4. **Create the tables and load companies** from your machine:
   ```bash
   npm install
   vercel env pull .env        # or copy DATABASE_URL into .env by hand
   npm run db:push
   npm run db:seed
   ```
5. **First fetch.** Either open the dashboard, go to Sources and press "Run all automated sources now", or run `npm run fetch` locally.
6. **Deploy.** The cron in `vercel.json` runs daily at 14:00 UTC (6 am Pacific, 8 am Central) and sends the digest at the end.

On the first fetch for a company, jobs are dated by their posting date, so old postings don't flood "New today".

## Daily use

- **Today** shows roles first seen in the last 24 hours, ranked by score.
- **Save, Applied, Hide** on each card. Saved and applied roles move to **Pipeline**.
- **Sources** shows each board's last run, errors, and a Run button. Red dot means the last run failed or came back empty when it usually has jobs.

## Scoring (out of 100)

| Part | Points |
| --- | --- |
| Company tier | A 30, B 20, C 10 |
| Role family | DTC and ecommerce, GM and business, commerce product 30. Industry, partnerships, AI commerce 20. Others 10 |
| Seniority | C level or VP 25, Director or Head of 20, Senior Manager at big tech 15 |
| Location | LA or OC 15, US remote 10, Workday "N Locations" 5 |

Rules are in `src/lib/match.ts`. After changing them run `npm run rescore`.

## Useful commands

```bash
npm run probe              # no database: fetch every board and print what would match
npm run probe -- workday   # one adapter type
npm run fetch              # fetch into the database
npm run rescore            # rerun match rules over open jobs
npm test                   # unit tests
```

### Local testing without Neon

```bash
echo 'DATABASE_URL=pglite:./.pglite' > .env
npx tsx scripts/local-db.ts ./.pglite
npm run db:seed && npm run fetch
DASHBOARD_PASSWORD=test npm run dev
```

## Known limits

- **Workday rate limits.** Workday answered some requests with HTTP 429 during testing. The adapter retries, runs Workday boards one at a time, and only pulls senior searches. If Vercel gets blocked, run `npm run fetch -- workday` from GitHub Actions or a home machine.
- **Fabletics** moved Workday sites. The key is set to `fabletics|wd1|fabletics`. Check the Sources page after the first run.
- **Vercel function time.** The cron route allows 300 seconds. If a run times out, split it with `/api/cron?adapter=workday` as a second cron.
- **Login** is a single password, not Google sign in as the spec planned. Swap in Auth.js later if you want it.
- **Not built yet (v2):** AI fit scoring, big tech adapters (Google, Amazon, Apple, Meta, TikTok, Shopify), other ATS adapters, Sheet sync.
