import { NextResponse } from "next/server";

import { getServerEnv } from "@/lib/env";
import { verifyUploadToken, writeLocalPart } from "@/lib/storage";

type RouteContext = {
  params: Promise<{ id: string; partIndex: string }>;
};

export async function PUT(request: Request, context: RouteContext) {
  const { id, partIndex: partIndexRaw } = await context.params;
  const partIndex = Number.parseInt(partIndexRaw, 10);
  if (Number.isNaN(partIndex) || partIndex < 0) {
    return NextResponse.json({ error: "Bad part index" }, { status: 400 });
  }

  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token || !verifyUploadToken(token, id, partIndex)) {
    return NextResponse.json({ error: "Invalid upload token" }, { status: 403 });
  }

  const buf = Buffer.from(await request.arrayBuffer());
  const { MAX_RECORDING_UPLOAD_BYTES } = getServerEnv();
  if (buf.byteLength > MAX_RECORDING_UPLOAD_BYTES) {
    return NextResponse.json({ error: "Part exceeds max upload size" }, { status: 413 });
  }

  await writeLocalPart(id, partIndex, buf);

  return NextResponse.json({ ok: true, bytes: buf.byteLength });
}