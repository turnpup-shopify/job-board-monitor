import { pipeline } from "@/lib/queries";
import { setStatus } from "../actions";
import { Nav } from "../components";

export const dynamic = "force-dynamic";

const COLUMNS = [
  ["saved", "Saved"],
  ["applied", "Applied"],
  ["interviewing", "Interviewing"],
  ["not_a_fit", "Not a fit"],
] as const;

const NEXT: Record<string, [string, string][]> = {
  saved: [["applied", "Applied"], ["not_a_fit", "Not a fit"]],
  applied: [["interviewing", "Interviewing"], ["not_a_fit", "Not a fit"]],
  interviewing: [["not_a_fit", "Not a fit"]],
  not_a_fit: [["saved", "Move to saved"]],
};

export default async function Pipeline() {
  const rows = await pipeline();
  return (
    <>
      <Nav />
      <main>
        <h1>Pipeline</h1>
        {COLUMNS.map(([key, label]) => {
          const items = rows.filter((r) => r.status === key);
          return (
            <section key={key}>
              <h2>{label} ({items.length})</h2>
              {items.length === 0 && <p className="small">None yet.</p>}
              {items.map((r) => (
                <article className="card" key={r.jobId}>
                  <h3><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></h3>
                  <div className="meta">
                    {r.company}
                    {r.score != null && ` · score ${r.score}`}
                    {r.closedAt && " · posting closed"}
                  </div>
                  <div className="actions">
                    {NEXT[key].map(([status, l]) => (
                      <form action={setStatus} key={status}>
                        <input type="hidden" name="jobId" value={r.jobId} />
                        <input type="hidden" name="status" value={status} />
                        <button className="btn" type="submit">{l}</button>
                      </form>
                    ))}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </main>
    </>
  );
}
