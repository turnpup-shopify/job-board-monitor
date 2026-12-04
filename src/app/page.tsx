import { listMatches, stats, type Filters } from "@/lib/queries";
import { ROLE_FAMILY_LABELS } from "@/lib/match";
import { JobCard, Nav } from "./components";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

const VIEW_TITLES = { new: "New in the last 24 hours", week: "New this week", all: "All open matching roles" };

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const view = (["new", "week", "all"].includes(sp.view ?? "") ? sp.view : "new") as Filters["view"];
  const filters: Filters = {
    view,
    family: sp.family || undefined,
    tier: sp.tier || undefined,
    area: sp.area || undefined,
    minScore: Number(sp.min) || undefined,
    q: sp.q || undefined,
    showHidden: sp.hidden === "1",
  };
  const [rows, s] = await Promise.all([listMatches(filters), stats()]);

  return (
    <>
      <Nav />
      <main>
        <div className="strip">
          <div className="stat"><b>{s.newToday}</b><span>New today</span></div>
          <div className="stat"><b>{s.newWeek}</b><span>This week</span></div>
          <div className="stat"><b>{s.saved}</b><span>Saved</span></div>
          <div className="stat"><b>{s.applied}</b><span>Applied</span></div>
          <div className="stat" title="Automated sources that ran without errors on their last run">
            <b><span className={s.sourcesOk === s.sourcesTotal ? "dot ok" : "dot error"} />{s.sourcesOk}/{s.sourcesTotal}</b>
            <span>Sources healthy</span>
          </div>
        </div>

        <h1>{VIEW_TITLES[view!]}</h1>

        <form className="filters" method="get">
          <input type="hidden" name="view" value={view} />
          <select name="family" defaultValue={filters.family ?? ""} aria-label="Role family">
            <option value="">All role families</option>
            {Object.entries(ROLE_FAMILY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <select name="tier" defaultValue={filters.tier ?? ""} aria-label="Company fit">
            <option value="">All tiers</option>
            <option value="A">Tier A</option>
            <option value="B">Tier B</option>
            <option value="C">Tier C</option>
          </select>
          <select name="area" defaultValue={filters.area ?? ""} aria-label="Location">
            <option value="">LA, OC and remote</option>
            <option value="la_oc">LA or OC only</option>
            <option value="remote">Remote only</option>
          </select>
          <select name="min" defaultValue={sp.min ?? ""} aria-label="Minimum score">
            <option value="">Any score</option>
            <option value="60">60+</option>
            <option value="70">70+</option>
            <option value="80">80+</option>
          </select>
          <input type="search" name="q" placeholder="Search title or company" defaultValue={filters.q ?? ""} />
          <button type="submit">Filter</button>
        </form>

        {rows.length === 0 ? (
          <p className="empty">
            Nothing here yet. {view === "new" ? "Try This week or All open." : "Loosen a filter or run a fetch from Sources."}
          </p>
        ) : (
          rows.map((r) => <JobCard key={r.jobId} r={r} />)
        )}
      </main>
    </>
  );
}
