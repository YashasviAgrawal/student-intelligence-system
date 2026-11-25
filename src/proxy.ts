import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, SESSION_COOKIE, verifySession } from "@/lib/auth/session";

/* Optimistic, cookie-only route protection. The Data Access Layer
   (lib/auth/dal.ts) re-checks on every page and Server Action. */

const PANEL_ROLE = { "/admin": "admin", "/mentor": "mentor", "/student": "student" } as const;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/" || pathname === "/login") {
    if (session) return NextResponse.redirect(new URL(ROLE_HOME[session.role], request.url));
    if (pathname === "/") return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.next();
  }

  const panel = (Object.keys(PANEL_ROLE) as (keyof typeof PANEL_ROLE)[]).find(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (!panel) return NextResponse.next();

  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session.role !== PANEL_ROLE[panel]) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/mentor/:path*", "/student/:path*"],
};
