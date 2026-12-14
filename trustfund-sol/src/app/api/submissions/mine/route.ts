import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { requireTesterUser } from "@/lib/tester-auth";

export async function GET() {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const submissions = await prisma.submission.findMany({
    where: { testerId: auth.user!.id },
    include: {
      study: {
        select: {
          id: true,
          title: true,
          payoutUsdcPerTester: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    submissions: submissions.map((s) => ({
      id: s.id,
      status: s.status,
      createdAt: s.createdAt,
      submittedAt: s.submittedAt,
      study: {
        ...s.study,
        payoutUsdcPerTester: s.study.payoutUsdcPerTester.toString(),
      },
    })),
  });
}