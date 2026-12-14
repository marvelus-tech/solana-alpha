import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { assertWalletAddress } from "@/lib/solana";
import { verifySiwsSignature } from "@/lib/siws";
import { SESSION_COOKIE, createSessionToken } from "@/lib/session";

const bodySchema = z.object({
  wallet: z.string(),
  message: z.string(),
  signature: z.string(),
});

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const { wallet: walletRaw, message, signature } = parsed.data;

  let wallet: string;
  try {
    wallet = assertWalletAddress(walletRaw);
  } catch {
    return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  }

  const nonceLine = message.split("\n").find((l) => l.startsWith("Nonce: "));
  if (!nonceLine) {
    return NextResponse.json({ error: "Invalid SIWS message" }, { status: 400 });
  }
  const nonce = nonceLine.replace("Nonce: ", "").trim();

  const record = await prisma.authNonce.findUnique({ where: { nonce } });
  if (
    !record ||
    record.used ||
    record.wallet !== wallet ||
    record.expiresAt < new Date()
  ) {
    return NextResponse.json({ error: "Nonce invalid or expired" }, { status: 401 });
  }

  if (!verifySiwsSignature(wallet, message, signature)) {
    return NextResponse.json({ error: "Signature verification failed" }, { status: 401 });
  }

  await prisma.authNonce.update({ where: { nonce }, data: { used: true } });

  const user = await prisma.user.upsert({
    where: { walletAddress: wallet },
    create: { walletAddress: wallet },
    update: { lastSignInAt: new Date() },
  });

  const token = await createSessionToken({
    sub: user.id,
    wallet: user.walletAddress,
    role: user.role,
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      wallet: user.walletAddress,
      role: user.role,
    },
  });
}