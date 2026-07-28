import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, constantTimeEqual, signToken, setSessionCookie, clearSessionCookie, dummyCompare } from "@/lib/auth";
import { ensureSeeded } from "@/lib/data";

// Simple in-memory rate limiter: 5 attempts per 15 min per IP
const attempts = new Map<string, { count: number; firstAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    attempts.set(ip, { count: 1, firstAt: now });
    return true;
  }
  entry.count++;
  return entry.count <= MAX_ATTEMPTS;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
  if (!checkRate(ip)) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const { email, password, accessCode } = body;

  const GENERIC = "Invalid credentials. Please check your email, password, and access code.";

  if (!email || !password || !accessCode) {
    return NextResponse.json({ error: GENERIC }, { status: 401 });
  }

  // Ensure database is seeded (admin exists) before checking credentials.
  // This is critical for fresh Turso databases on Vercel.
  await ensureSeeded();

  const admin = await db.admin.findFirst({ where: { email: { contains: email.toLowerCase() } } });

  if (!admin) {
    dummyCompare();
    return NextResponse.json({ error: GENERIC }, { status: 401 });
  }

  const pwOk = verifyPassword(password, admin.passwordHash);
  const codeOk = constantTimeEqual(String(accessCode), admin.accessCode);

  if (!pwOk || !codeOk) {
    return NextResponse.json({ error: GENERIC }, { status: 401 });
  }

  const token = signToken({ id: admin.id, email: admin.email, name: admin.name });
  await setSessionCookie(token);

  await db.admin.update({
    where: { id: admin.id },
    data: { last_login_at: Date.now(), last_login_ip: ip },
  });

  return NextResponse.json({ ok: true, name: admin.name });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
