import { SignJWT, jwtVerify } from "jose";

import type { UserRole } from "@prisma/client";

import { getServerEnv } from "./env";

export const SESSION_COOKIE = "tf_session";

export type SessionPayload = {
  sub: string;
  wallet: string;
  role: UserRole;
};

function secretKey() {
  return new TextEncoder().encode(getServerEnv().AUTH_SECRET);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ wallet: payload.wallet, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const wallet = payload.wallet;
    const role = payload.role;
    const sub = payload.sub;
    if (typeof wallet !== "string" || typeof role !== "string" || typeof sub !== "string") {
      return null;
    }
    return { sub, wallet, role: role as UserRole };
  } catch {
    return null;
  }
}