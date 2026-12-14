import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { requireTesterUser } from "@/lib/tester-auth";
import { serializableStudy } from "@/lib/submission-reserve";

export async function GET() {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const studies = await prisma.study.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  const openStudies = studies.filter((s) => s.slotsFilled < s.totalSlots);

  return NextResponse.json({
    studies: openStudies.map(serializableStudy),
  });
}