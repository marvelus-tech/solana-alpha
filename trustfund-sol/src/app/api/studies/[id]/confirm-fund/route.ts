import { NextResponse } from "next/server";
import { Connection } from "@solana/web3.js";
import { z } from "zod";
import { PaymentKind, PaymentStatus } from "@prisma/client";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import {
  assertStudyTransition,
  StudyStatusError,
} from "@/lib/study-status";
import { baseUnitsToUsdc } from "@/lib/usdc";
import { verifyFundStudyTransaction } from "@/lib/trustfund/verify-funding";

const bodySchema = z.object({
  txSignature: z.string().min(64).max(128),
  createTxSignature: z.string().min(64).max(128).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireBrandUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const study = await prisma.study.findFirst({
    where: { id, brandId: auth.user!.id },
  });
  if (!study) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (study.status !== "DRAFT" && study.status !== "FUNDED") {
    return NextResponse.json(
      { error: "Study is already funded or closed" },
      { status: 409 },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const env = getServerEnv();
  const connection = new Connection(env.SOLANA_RPC_URL, "confirmed");

  const verification = await verifyFundStudyTransaction({
    connection,
    programId: env.TRUSTFUND_PROGRAM_ID,
    usdcMint: env.USDC_MINT,
    brandWallet: auth.user!.walletAddress,
    chainStudyIdHex: study.chainStudyId,
    requiredDepositUsdc: study.requiredDepositUsdc,
    txSignature: parsed.data.txSignature,
  });

  if (!verification.ok) {
    const status =
      verification.code === "tx_failed" ? 502 : 400;
    return NextResponse.json(
      { error: verification.message, code: verification.code },
      { status },
    );
  }

  const fundedUsdc = baseUnitsToUsdc(verification.fundedBaseUnits);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      let status = study.status;
      if (status === "DRAFT") {
        status = assertStudyTransition(status, "draftToFunded");
      }
      status = assertStudyTransition(status, "fundedToActive");

      const row = await tx.study.update({
        where: { id: study.id },
        data: {
          status,
          studyPda: verification.studyPda,
          vaultAta: verification.vaultAta,
          depositTxSignature: parsed.data.txSignature,
          createTxSignature: parsed.data.createTxSignature ?? study.createTxSignature,
          fundedAmountUsdc: fundedUsdc,
        },
      });

      await tx.payment.create({
        data: {
          studyId: study.id,
          userId: auth.user!.id,
          kind: PaymentKind.DEPOSIT,
          amountUsdc: fundedUsdc,
          status: PaymentStatus.CONFIRMED,
          txSignature: parsed.data.txSignature,
        },
      });

      return row;
    });

    return NextResponse.json({ study: updated });
  } catch (e) {
    if (e instanceof StudyStatusError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }
}