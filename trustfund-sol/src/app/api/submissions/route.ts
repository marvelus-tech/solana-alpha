import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { reserveSubmissionSlot } from "@/lib/submission-reserve";
import { requireTesterUser } from "@/lib/tester-auth";

export async function POST(request: Request) {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const studyId =
    typeof body === "object" &&
    body !== null &&
    "studyId" in body &&
    typeof (body as { studyId: unknown }).studyId === "string"
      ? (body as { studyId: string }).studyId
      : null;

  if (!studyId) {
    return NextResponse.json({ error: "studyId required" }, { status: 400 });
  }

  const result = await reserveSubmissionSlot(studyId, auth.user!.id);
  if (!result.ok) {
    if (result.code === "already_pending") {
      const existing = await prisma.submission.findUnique({
        where: {
          studyId_testerId: { studyId, testerId: auth.user!.id },
        },
      });
      if (existing?.status === "PENDING") {
        return NextResponse.json({
          submissionId: existing.id,
          status: existing.status,
          resumed: true,
        });
      }
    }
    const status =
      result.code === "already_pending"
        ? 409
        : result.code === "slots_full"
          ? 409
          : 400;
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status },
    );
  }

  return NextResponse.json(
    { submissionId: result.submissionId, status: "PENDING" },
    { status: 201 },
  );
}