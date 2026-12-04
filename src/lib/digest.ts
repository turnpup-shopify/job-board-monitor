import { Resend } from "resend";
import { listMatches, type MatchRow } from "./queries";
import { ROLE_FAMILY_LABELS, type RoleFamily } from "./match";
import type { CompanyRunResult } from "./run";

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export function digestHtml(rows: MatchRow[], failures: CompanyRunResult[], appUrl?: string) {
  const items = rows
    .map(
      (r) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e5e5e5">
<a href="${esc(r.url)}" style="color:#111;font-weight:600;text-decoration:none">${esc(r.title)}</a><br>
<span style="color:#555;font-size:13px">${esc(r.company)} · ${esc(ROLE_FAMILY_LABELS[r.roleFamily as RoleFamily] ?? r.roleFamily)} · ${esc(r.location ?? "")} · score ${r.score}</span>
</td></tr>`,
    )
    .join("");
  const fail = failures.length
    ? `<p style="color:#555;font-size:13px">Sources that failed today: ${failures.map((f) => esc(f.company)).join(", ")}</p>`
    : "";
  const link = appUrl ? `<p><a href="${esc(appUrl)}">Open the dashboard</a></p>` : "";
  return `<div style="font-family:system-ui,sans-serif;max-width:560px">
<h2 style="margin:0 0 8px">${rows.length} new role${rows.length === 1 ? "" : "s"} today</h2>
<table style="width:100%;border-collapse:collapse">${items}</table>${fail}${link}</div>`;
}

export async function sendDigest(results: CompanyRunResult[]) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.DIGEST_TO;
  if (!key || !to) return { sent: false, reason: "RESEND_API_KEY or DIGEST_TO not set" };
  const rows = (await listMatches({ view: "new" }, 10)).filter((r) => !r.status);
  const failures = results.filter((r) => r.status === "error" || r.status === "suspect");
  if (!rows.length) return { sent: false, reason: "nothing new" };
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: process.env.DIGEST_FROM || "Job Monitor <onboarding@resend.dev>",
    to: to.split(",").map((s) => s.trim()),
    subject: `${rows.length} new role${rows.length === 1 ? "" : "s"}: ${rows[0].title} at ${rows[0].company}`,
    html: digestHtml(rows, failures, process.env.APP_URL),
  });
  if (error) return { sent: false, reason: error.message };
  return { sent: true, count: rows.length };
}
