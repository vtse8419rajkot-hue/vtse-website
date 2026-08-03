import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = process.env.ADMIN_JWT_SECRET || "fallback-dev-secret-change-me";
const COOKIE_NAME = "vtse_admin_session";

// Rate limiting store (in-memory)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX = 100; // max requests per window per IP

async function verify(token: string): Promise<boolean> {
  try {
    const secret = new TextEncoder().encode(JWT_SECRET);
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  entry.count++;
  return entry.count <= RATE_LIMIT_MAX;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";

  // Rate limiting for API routes
  if (pathname.startsWith("/api/")) {
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }
  }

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

  // Add security headers to all responses
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "index, follow");
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
