import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { assertWalletAddress } from "@/lib/solana";
import { buildSiwsMessage, createNonceValue, nonceExpiresAt } from "@/lib/siws";

const querySchema = z.object({
  wallet: z.string().min(32).max(64),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ wallet: searchParams.get("wallet") ?? "" });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid wallet" }, { status: 400 });
  }

  let wallet: string;
  try {
    wallet = assertWalletAddress(parsed.data.wallet);
  } catch {
    return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
  }

  const nonce = createNonceValue();
  const issuedAt = new Date().toISOString();
  const message = buildSiwsMessage(wallet, nonce, issuedAt);

  await prisma.authNonce.create({
    data: {
      wallet,
      nonce,
      expiresAt: nonceExpiresAt(),
    },
  });

  return NextResponse.json({ wallet, nonce, issuedAt, message });
}