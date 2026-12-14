import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

import { SESSION_COOKIE, type SessionPayload } from "@/lib/session";

const BRAND_PREFIX = "/brand";
const TESTER_PREFIX = "/tester";
const PROTECTED_PREFIXES = ["/dashboard", BRAND_PREFIX, TESTER_PREFIX];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

async function readSession(request: NextRequest): Promise<SessionPayload | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (
      typeof payload.sub !== "string" ||
      typeof payload.wallet !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      wallet: payload.wallet,
      role: payload.role as SessionPayload["role"],
    };
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isProtected(pathname)) {
    return NextResponse.next();
  }

  const session = await readSession(request);
  if (!session) {
    const signIn = new URL("/", request.url);
    signIn.searchParams.set("next", pathname);
    return NextResponse.redirect(signIn);
  }

  if (pathname.startsWith(BRAND_PREFIX) && session.role === "TESTER") {
    return NextResponse.redirect(new URL("/tester", request.url));
  }

  if (pathname.startsWith(TESTER_PREFIX) && session.role === "BRAND") {
    return NextResponse.redirect(new URL("/brand", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/brand/:path*", "/tester/:path*"],
};