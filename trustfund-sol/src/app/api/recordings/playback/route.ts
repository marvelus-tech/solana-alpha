import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

import { verifyPlaybackToken } from "@/lib/storage";

const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

export async function GET(request: Request) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  const token = url.searchParams.get("token");
  if (!key || !token || !verifyPlaybackToken(token, key)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!key.startsWith("recordings/") || key.includes("..")) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const relative = key.replace(/^recordings\//, "");
  const filePath = path.join(LOCAL_UPLOAD_ROOT, relative);
  const data = await readFile(filePath);

  return new NextResponse(data, {
    headers: {
      "Content-Type": "video/webm",
      "Cache-Control": "private, max-age=60",
    },
  });
}