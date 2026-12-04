import Link from "next/link";
import { logout, setStatus } from "./actions";
import { ROLE_FAMILY_LABELS, SENIORITY_LABELS, type RoleFamily, type Seniority } from "@/lib/match";
import type { MatchRow } from "@/lib/queries";

export function Nav() {
  return (
    <nav className="nav">
      <span className="brand">Job Monitor</span>
      <Link href="/">Today</Link>
      <Link href="/?view=week">This week</Link>
      <Link href="/?view=all">All open</Link>
      <Link href="/pipeline">Pipeline</Link>
      <Link href="/sources">Sources</Link>
      <span className="spacer" />
      <form action={logout}>
        <button className="btn" type="submit">Log out</button>
      </form>
    </nav>
  );
}

const STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  applied: "Applied",
  interviewing: "Interviewing",
  not_a_fit: "Not a fit",
  hidden: "Hidden",
};

function ago(d: Date | null) {
  if (!d) return "";
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

function StatusButton({ jobId, status, label, primary }: { jobId: number; status: string; label: string; primary?: boolean }) {
  return (
    <form action={setStatus}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="status" value={status} />
      <button className={primary ? "btn primary" : "btn"} type="submit">{label}</button>
    </form>
  );
}

export function JobCard({ r }: { r: MatchRow }) {
  return (
    <article className="card">
      <div className="top">
        <div>
          <h3>
            <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
          </h3>
          <div className="meta">
            {r.company} · {r.location || "Location not listed"} · first seen {ago(r.firstSeenAt)}
          </div>
        </div>
        <div className={r.score >= 80 ? "score hi" : "score"} title="Fit score out of 100">{r.score}</div>
      </div>
      <div className="badges">
        <span className={`badge tier${r.fitTier}`}>Tier {r.fitTier}</span>
        <span className="badge">{ROLE_FAMILY_LABELS[r.roleFamily as RoleFamily] ?? r.roleFamily}</span>
        <span className="badge">{SENIORITY_LABELS[r.seniority as Seniority] ?? r.seniority}</span>
        <span className="badge">{r.locationBucket === "la_oc" ? "LA or OC" : r.locationBucket === "remote" ? "Remote" : "Several locations"}</span>
        {r.status && <span className="badge status">{STATUS_LABELS[r.status]}</span>}
      </div>
      {r.aiReason && <p className="small">{r.aiReason}</p>}
      <div className="actions">
        <a className="btn primary" href={r.url} target="_blank" rel="noreferrer">Open posting</a>
        {r.status !== "saved" && <StatusButton jobId={r.jobId} status="saved" label="Save" />}
        {r.status !== "applied" && <StatusButton jobId={r.jobId} status="applied" label="Applied" />}
        {r.status !== "hidden" && <StatusButton jobId={r.jobId} status="hidden" label="Hide" />}
        {r.status && <StatusButton jobId={r.jobId} status="clear" label="Clear" />}
      </div>
    </article>
  );
}
