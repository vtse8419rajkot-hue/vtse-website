import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || "fallback-dev-secret-change-me";
const COOKIE_NAME = "vtse_admin_session";

async function verify(token: string): Promise<boolean> {
  try {
    const secret = new TextEncoder().encode(JWT_SECRET);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Block all /api/admin/* routes (except auth and session) without valid JWT
  if (pathname.startsWith("/api/admin/")) {
    const isAuthRoute = pathname === "/api/admin/auth";
    const isSessionRoute = pathname === "/api/admin/session";
    if (!isAuthRoute && !isSessionRoute) {
      const token = req.cookies.get(COOKIE_NAME)?.value;
      if (!token || !(await verify(token))) {
        return NextResponse.json(
          { error: "Unauthorized. Please log in." },
          { status: 401 }
        );
      }
    }
  }

  const response = NextResponse.next();
  return response;
}

export const config = {
  matcher: ["/api/admin/:path*"],
};
