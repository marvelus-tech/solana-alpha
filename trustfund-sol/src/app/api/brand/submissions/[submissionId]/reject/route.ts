import { NextResponse } from "next/server";
import { SubmissionStatus } from "@prisma/client";
import { z } from "zod";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { releaseRejectedSubmission } from "@/lib/submission-reserve";
import { refreshStudyReviewStatus } from "@/lib/study-review-status";

const bodySchema = z.object({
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
    include: { study: true },
  });
  if (!submission || submission.study.brandId !== auth.user!.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (submission.status !== SubmissionStatus.SUBMITTED) {
    return NextResponse.json(
      { error: "Only submitted recordings can be rejected" },
      { status: 409 },
    );
  }

  let json: unknown;
  try {
    json = await request.json().catch(() => ({}));
  } catch {
    json = {};
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: SubmissionStatus.REJECTED,
      brandReviewNotes: parsed.data.notes ?? null,
    },
  });

  await releaseRejectedSubmission(submissionId);

  await prisma.$transaction(async (tx) => {
    await refreshStudyReviewStatus(submission.studyId, tx);
  });

  return NextResponse.json({ ok: true, status: SubmissionStatus.REJECTED });
}