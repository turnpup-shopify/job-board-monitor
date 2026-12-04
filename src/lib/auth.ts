export const AUTH_COOKIE = "jbm_auth";

// The cookie holds a hash of the password, never the password itself.
export async function passwordToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`job-board-monitor:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function expectedToken(): Promise<string | null> {
  const pw = process.env.DASHBOARD_PASSWORD;
  return pw ? passwordToken(pw) : null;
}
