"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, jobActions } from "@/db";
import { AUTH_COOKIE, expectedToken, passwordToken } from "@/lib/auth";
import { runAll } from "@/lib/run";

const STATUSES = ["saved", "applied", "interviewing", "not_a_fit", "hidden"] as const;

export async function setStatus(formData: FormData) {
  const jobId = Number(formData.get("jobId"));
  const status = String(formData.get("status"));
  if (!jobId) return;
  const d = db();
  if (status === "clear") {
    await d.delete(jobActions).where(eq(jobActions.jobId, jobId));
  } else if ((STATUSES as readonly string[]).includes(status)) {
    await d
      .insert(jobActions)
      .values({ jobId, status, updatedAt: new Date() })
      .onConflictDoUpdate({ target: jobActions.jobId, set: { status, updatedAt: new Date() } });
  }
  revalidatePath("/", "layout");
}

export async function runNow(formData: FormData) {
  const companyId = Number(formData.get("companyId")) || undefined;
  await runAll({ companyId });
  revalidatePath("/", "layout");
}

export async function login(formData: FormData) {
  const expected = await expectedToken();
  const token = await passwordToken(String(formData.get("password") || ""));
  if (!expected || token !== expected) redirect("/login?error=1");
  (await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect("/login");
}
