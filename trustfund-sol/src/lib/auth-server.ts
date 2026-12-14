import { cookies } from "next/headers";

import { SESSION_COOKIE, verifySessionToken, type SessionPayload } from "./session";

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function roleCanAccessBrand(role: SessionPayload["role"]): boolean {
  return role === "BRAND" || role === "BOTH";
}

export function roleCanAccessTester(role: SessionPayload["role"]): boolean {
  return role === "TESTER" || role === "BOTH";
}