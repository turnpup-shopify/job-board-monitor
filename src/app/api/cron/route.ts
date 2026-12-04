import { NextResponse } from "next/server";
import { runAll } from "@/lib/run";
import { sendDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Vercel Cron sends "Authorization: Bearer $CRON_SECRET".
// Optional query params: ?company=<id> runs one company, ?adapter=workday runs one adapter type,
// ?digest=0 skips the email.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const companyId = Number(url.searchParams.get("company")) || undefined;
  const adapterType = url.searchParams.get("adapter") || undefined;
  const results = await runAll({ companyId, adapterType });
  const digest = url.searchParams.get("digest") === "0" ? { sent: false, reason: "skipped" } : await sendDigest(results);
  return NextResponse.json({
    ran: results.length,
    ok: results.filter((r) => r.status === "ok").length,
    failed: results.filter((r) => r.status === "error" || r.status === "suspect"),
    newMatches: results.reduce((n, r) => n + r.newMatches, 0),
    digest,
  });
}
