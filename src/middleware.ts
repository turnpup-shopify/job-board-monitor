import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, expectedToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const expected = await expectedToken();
  if (!expected) {
    return new NextResponse("Set DASHBOARD_PASSWORD to open the dashboard.", { status: 503 });
  }
  if (req.cookies.get(AUTH_COOKIE)?.value === expected) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login page, the cron endpoint and static files
  matcher: ["/((?!login|api/cron|_next/static|_next/image|favicon.ico).*)"],
};
