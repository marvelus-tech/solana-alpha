import { NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import { createStudySchema } from "@/lib/study-schema";
import {
  chainStudyIdToHex,
  generateChainStudyId,
} from "@/lib/chain-study-id";
import { computeRequiredDepositUsdc } from "@/lib/usdc";

export async function GET() {
  const auth = await requireBrandUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const studies = await prisma.study.findMany({
    where: { brandId: auth.user!.id },
    orderBy: { createdAt: "desc" },
  });

  const { PLATFORM_FEE_BPS } = getServerEnv();

  return NextResponse.json({
    studies,
    platformFeeBps: PLATFORM_FEE_BPS,
    feeNote:
      "Platform fee is taken on tester payout, not on your deposit (see money map).",
  });
}

export async function POST(request: Request) {
  const auth = await requireBrandUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createStudySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const payout = new Decimal(data.payoutUsdcPerTester);
  const requiredDeposit = computeRequiredDepositUsdc(data.totalSlots, payout);
  const chainId = generateChainStudyId();

  const study = await prisma.study.create({
    data: {
      brandId: auth.user!.id,
      title: data.title,
      description: data.description,
      prototypeUrl: data.prototypeUrl,
      tasks: data.tasks,
      totalSlots: data.totalSlots,
      payoutUsdcPerTester: payout,
      requiredDepositUsdc: requiredDeposit,
      chainStudyId: chainStudyIdToHex(chainId),
    },
  });

  getPublicEnv();

  return NextResponse.json({ study }, { status: 201 });
}