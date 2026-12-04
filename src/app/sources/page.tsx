import { sourceHealth } from "@/lib/queries";
import { runNow } from "../actions";
import { Nav } from "../components";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function when(d: Date | null) {
  if (!d) return "never";
  return new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default async function Sources() {
  const rows = await sourceHealth();
  const auto = rows.filter((r) => r.adapterType !== "manual");
  const manual = rows.filter((r) => r.adapterType === "manual");

  return (
    <>
      <Nav />
      <main>
        <h1>Sources</h1>
        <p className="small">
          {auto.length} boards are read automatically each morning. {manual.length} need a check by hand until they get an adapter.
        </p>
        <form action={runNow} style={{ margin: "12px 0" }}>
          <button className="btn primary" type="submit">Run all automated sources now</button>
        </form>

        <h2>Automated</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Company</th><th>Source</th><th>Last run</th><th>Jobs</th><th>Matches</th><th /></tr>
            </thead>
            <tbody>
              {auto.map((r) => (
                <tr key={r.id}>
                  <td><span className={`dot ${r.lastStatus ?? ""}`} />{r.name} <span className="small">({r.fitTier})</span></td>
                  <td>{r.adapterType}</td>
                  <td>
                    {when(r.lastRunAt)}
                    {r.error && <div className="error">{r.error}</div>}
                  </td>
                  <td>{r.jobsFound ?? ""}</td>
                  <td>{r.openMatches}</td>
                  <td>
                    <form action={runNow}>
                      <input type="hidden" name="companyId" value={r.id} />
                      <button className="btn" type="submit">Run</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>Check by hand</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Company</th><th>Tier</th><th>Area</th><th>Careers page</th></tr>
            </thead>
            <tbody>
              {manual.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.fitTier}</td>
                  <td>{r.area}</td>
                  <td><a href={r.careersUrl} target="_blank" rel="noreferrer">Open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
