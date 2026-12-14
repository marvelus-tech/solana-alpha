import { NextResponse } from "next/server";
import { Connection } from "@solana/web3.js";
import {
  PaymentKind,
  PaymentStatus,
  SubmissionStatus,
} from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { z } from "zod";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { refreshStudyReviewStatus } from "@/lib/study-review-status";
import { baseUnitsToUsdc } from "@/lib/usdc";
import { verifyApprovePayoutTransaction } from "@/lib/trustfund/verify-payout";

const bodySchema = z.object({
  txSignature: z.string().min(64).max(128),
  notes: z.string().max(4000).optional(),
});

type RouteContext = { params: Promise<{ submissionId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireBrandUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { submissionId } = await context.params;
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      study: true,
      tester: { select: { id: true, walletAddress: true } },
    },
  });
  if (!submission || submission.study.brandId !== auth.user!.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (submission.status !== SubmissionStatus.SUBMITTED) {
    return NextResponse.json(
      { error: "Submission is not awaiting approval" },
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

  const verification = await verifyApprovePayoutTransaction({
    connection,
    programId: env.TRUSTFUND_PROGRAM_ID,
    usdcMint: env.USDC_MINT,
    brandWallet: auth.user!.walletAddress,
    chainStudyIdHex: submission.study.chainStudyId,
    expectedGrossUsdc: submission.study.payoutUsdcPerTester,
    platformFeeBps: env.PLATFORM_FEE_BPS,
    testerWallet: submission.tester.walletAddress,
    txSignature: parsed.data.txSignature,
  });

  if (!verification.ok) {
    const status = verification.code === "tx_failed" ? 502 : 400;
    return NextResponse.json(
      { error: verification.message, code: verification.code },
      { status },
    );
  }

  const grossUsdc = baseUnitsToUsdc(verification.grossBaseUnits);
  const testerUsdc = baseUnitsToUsdc(verification.testerBaseUnits);
  const feeUsdc = baseUnitsToUsdc(verification.feeBaseUnits);

  await prisma.$transaction(async (tx) => {
    await tx.submission.update({
      where: { id: submissionId },
      data: {
        status: SubmissionStatus.PAID,
        brandReviewNotes: parsed.data.notes ?? null,
        payoutTxSignature: parsed.data.txSignature,
      },
    });

    await tx.payment.updateMany({
      where: {
        submissionId,
        kind: PaymentKind.HOLD,
        status: PaymentStatus.PENDING,
      },
      data: { status: PaymentStatus.CONFIRMED },
    });

    await tx.payment.create({
      data: {
        studyId: submission.studyId,
        submissionId,
        userId: submission.testerId,
        kind: PaymentKind.PAYOUT,
        amountUsdc: testerUsdc,
        status: PaymentStatus.CONFIRMED,
        txSignature: parsed.data.txSignature,
      },
    });

    if (feeUsdc.greaterThan(new Decimal(0))) {
      await tx.payment.create({
        data: {
          studyId: submission.studyId,
          submissionId,
          userId: auth.user!.id,
          kind: PaymentKind.FEE,
          amountUsdc: feeUsdc,
          platformFeeUsdc: feeUsdc,
          status: PaymentStatus.CONFIRMED,
          txSignature: parsed.data.txSignature,
        },
      });
    }

    void grossUsdc;
    await refreshStudyReviewStatus(submission.studyId, tx);
  });

  return NextResponse.json({
    ok: true,
    status: SubmissionStatus.PAID,
    txSignature: parsed.data.txSignature,
  });
}