import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { requireTesterUser } from "@/lib/tester-auth";
import { serializableStudy } from "@/lib/submission-reserve";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const study = await prisma.study.findUnique({ where: { id } });

  if (!study || study.status !== "ACTIVE") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const brand = await prisma.user.findUnique({
    where: { id: study.brandId },
    select: { walletAddress: true, displayName: true },
  });

  const wallet = brand?.walletAddress ?? "";
  const pseudonym =
    brand?.displayName ??
    `Brand${wallet.slice(0, 4)}…${wallet.slice(-4)}`;

  const existingSubmission = await prisma.submission.findUnique({
    where: {
      studyId_testerId: { studyId: id, testerId: auth.user!.id },
    },
    select: { id: true, status: true },
  });

  return NextResponse.json({
    study: serializableStudy(study),
    brandPseudonym: pseudonym,
    slotsRemaining: study.totalSlots - study.slotsFilled,
    existingSubmission,
  });
}