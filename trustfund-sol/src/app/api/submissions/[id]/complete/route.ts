import { NextResponse } from "next/server";
import { SubmissionStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { assembleRecordingFromParts } from "@/lib/storage";
import { refreshStudyReviewStatus } from "@/lib/study-review-status";
import { requireTesterUser } from "@/lib/tester-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: { study: true },
  });
  if (!submission || submission.testerId !== auth.user!.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (submission.status !== "PENDING") {
    return NextResponse.json({ error: "Already finalized" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const partCount =
    typeof body === "object" &&
    body !== null &&
    "partCount" in body &&
    typeof (body as { partCount: unknown }).partCount === "number"
      ? (body as { partCount: number }).partCount
      : 0;
  const durationSeconds =
    typeof body === "object" &&
    body !== null &&
    "durationSeconds" in body &&
    typeof (body as { durationSeconds: unknown }).durationSeconds === "number"
      ? (body as { durationSeconds: number }).durationSeconds
      : 0;
  const uploadedBytes =
    typeof body === "object" &&
    body !== null &&
    "uploadedBytes" in body &&
    typeof (body as { uploadedBytes: unknown }).uploadedBytes === "number"
      ? (body as { uploadedBytes: number }).uploadedBytes
      : 0;

  if (partCount < 1) {
    return NextResponse.json({ error: "partCount required" }, { status: 400 });
  }

  const { MAX_RECORDING_UPLOAD_BYTES } = getServerEnv();
  if (uploadedBytes > MAX_RECORDING_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Recording exceeds max size" }, { status: 413 });
  }

  if (durationSeconds < submission.study.minDurationSeconds) {
    return NextResponse.json(
      {
        error: `Recording must be at least ${submission.study.minDurationSeconds} seconds`,
      },
      { status: 400 },
    );
  }

  const recordingKey = await assembleRecordingFromParts(id, partCount);

  await prisma.$transaction(async (tx) => {
    await tx.submission.update({
      where: { id },
      data: {
        status: SubmissionStatus.SUBMITTED,
        recordingKey,
        durationSeconds,
        uploadedBytes: BigInt(uploadedBytes),
        uploadParts: partCount,
        submittedAt: new Date(),
      },
    });
    await refreshStudyReviewStatus(submission.studyId, tx);
  });

  return NextResponse.json({ ok: true, status: "SUBMITTED", recordingKey });
}