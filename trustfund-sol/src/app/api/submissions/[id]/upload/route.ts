import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import { createPartUploadTarget } from "@/lib/storage";
import { requireTesterUser } from "@/lib/tester-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireTesterUser();
  if (auth.error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission || submission.testerId !== auth.user!.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (submission.status !== "PENDING") {
    return NextResponse.json(
      { error: "Submission is not accepting uploads" },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const partIndex =
    typeof body === "object" &&
    body !== null &&
    "partIndex" in body &&
    typeof (body as { partIndex: unknown }).partIndex === "number"
      ? (body as { partIndex: number }).partIndex
      : -1;

  if (partIndex < 0 || partIndex > 10_000) {
    return NextResponse.json({ error: "Invalid partIndex" }, { status: 400 });
  }

  const { MAX_RECORDING_UPLOAD_BYTES, RECORDING_CHUNK_BYTES } = getServerEnv();
  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL;

  const target = await createPartUploadTarget(id, partIndex, appUrl);

  return NextResponse.json({
    uploadUrl: target.uploadUrl,
    objectKey: target.objectKey,
    maxUploadBytes: MAX_RECORDING_UPLOAD_BYTES,
    chunkBytes: RECORDING_CHUNK_BYTES,
  });
}