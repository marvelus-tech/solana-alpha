import { NextResponse } from "next/server";

import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { getPublicEnv } from "@/lib/env";
import { createPlaybackUrl } from "@/lib/storage";

type RouteContext = { params: Promise<{ submissionId: string }> };

export async function GET(_request: Request, context: RouteContext) {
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

  if (!submission.recordingKey) {
    return NextResponse.json({ error: "No recording yet" }, { status: 404 });
  }

  const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL;
  const playbackUrl = await createPlaybackUrl(submission.recordingKey, appUrl);

  return NextResponse.json({
    playbackUrl,
    expiresInSeconds: 900,
    submissionId: submission.id,
    status: submission.status,
  });
}