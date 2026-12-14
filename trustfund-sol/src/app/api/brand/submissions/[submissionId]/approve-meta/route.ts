import { NextResponse } from "next/server";
import { PublicKey } from "@solana/web3.js";
import { SubmissionStatus } from "@prisma/client";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { getServerEnv, getPublicEnv } from "@/lib/env";
import { hexToChainStudyId } from "@/lib/chain-study-id";
import {
  findPlatformFeeAuthority,
  findPlatformFeeVaultAta,
  findStudyPda,
  findStudyVaultAta,
  getTrustfundProgramId,
} from "@/lib/trustfund/pdas";
import { usdcToBaseUnits } from "@/lib/usdc";

type RouteContext = { params: Promise<{ submissionId: string }> };

/** Read-only payout account bundle for wallet-built approve_payout tx. */
export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireBrandUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { submissionId } = await context.params;
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: {
      study: true,
      tester: { select: { walletAddress: true } },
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

  const env = getServerEnv();
  const publicEnv = getPublicEnv();
  const programId = getTrustfundProgramId(env.TRUSTFUND_PROGRAM_ID);
  const brandPk = new PublicKey(auth.user!.walletAddress);
  const mintPk = new PublicKey(env.USDC_MINT);
  const testerPk = new PublicKey(submission.tester.walletAddress);
  const chainStudyId = hexToChainStudyId(submission.study.chainStudyId);
  const [studyPda] = findStudyPda(programId, brandPk, chainStudyId);
  const vaultAta = findStudyVaultAta(mintPk, studyPda);
  const [platformFeeAuthority] = findPlatformFeeAuthority(programId, mintPk);
  const platformFeeVault = findPlatformFeeVaultAta(mintPk, platformFeeAuthority);

  const payoutBaseUnits = usdcToBaseUnits(submission.study.payoutUsdcPerTester);

  return NextResponse.json({
    submissionId,
    studyId: submission.studyId,
    payoutUsdc: submission.study.payoutUsdcPerTester.toString(),
    payoutBaseUnits: payoutBaseUnits.toString(),
    platformFeeBps: env.PLATFORM_FEE_BPS,
    programId: publicEnv.NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID,
    usdcMint: publicEnv.NEXT_PUBLIC_USDC_MINT,
    brand: brandPk.toBase58(),
    tester: testerPk.toBase58(),
    studyPda: studyPda.toBase58(),
    studyVault: vaultAta.toBase58(),
    platformFeeAuthority: platformFeeAuthority.toBase58(),
    platformFeeVault: platformFeeVault.toBase58(),
    chainStudyId: submission.study.chainStudyId,
  });
}