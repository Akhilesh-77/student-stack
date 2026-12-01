import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import { getAuthContextByUserId } from "@/lib/data-store";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/listings/new",
  "/my-listings",
  "/requests",
  "/messages",
  "/saved",
  "/notifications",
  "/settings",
  "/onboarding",
  "/admin",
  "/report",
  "/profile/edit",
];

function isProtectedPath(pathname: string): boolean {
  if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  if (/^\/listings\/[^/]+\/edit/.test(pathname)) {
    return true;
  }
  return false;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin")) {
    const ctx = await getAuthContextByUserId(session.uid);
    if (!ctx || ctx.profile.is_suspended || !ctx.isAdmin) {
      return NextResponse.redirect(
        new URL("/dashboard?error=admin_only", request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|icons/|demo/|uploads/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
