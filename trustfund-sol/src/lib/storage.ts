import { createHmac, timingSafeEqual } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import { getServerEnv } from "@/lib/env";

const LOCAL_UPLOAD_ROOT = path.join(process.cwd(), ".uploads");

type UploadTokenPayload = {
  submissionId: string;
  partIndex: number;
  exp: number;
};

function uploadTokenSecret(): string {
  return getServerEnv().AUTH_SECRET;
}

function signUploadToken(payload: UploadTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", uploadTokenSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyUploadToken(
  token: string,
  submissionId: string,
  partIndex: number,
): boolean {
  const [body, sig] = token.split(".");
  if (!body || !sig) return false;
  const expected = createHmac("sha256", uploadTokenSecret())
    .update(body)
    .digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return false;
    }
  } catch {
    return false;
  }
  let payload: UploadTokenPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString()) as UploadTokenPayload;
  } catch {
    return false;
  }
  if (payload.submissionId !== submissionId || payload.partIndex !== partIndex) {
    return false;
  }
  if (payload.exp < Date.now()) return false;
  return true;
}

function recordingPartKey(submissionId: string, partIndex: number): string {
  return `recordings/${submissionId}/part-${partIndex}.webm`;
}

function recordingFinalKey(submissionId: string): string {
  return `recordings/${submissionId}/recording.webm`;
}

function hasSupabaseConfig(): boolean {
  const env = getServerEnv();
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

async function supabaseSignedReadUrl(objectKey: string): Promise<string> {
  const env = getServerEnv();
  const bucket = env.SUPABASE_STORAGE_BUCKET ?? "recordings";
  const res = await fetch(
    `${env.SUPABASE_URL}/storage/v1/object/sign/${bucket}/${objectKey}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: 900 }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase signed read failed: ${text}`);
  }
  const json = (await res.json()) as { signedURL: string };
  return `${env.SUPABASE_URL}/storage/v1${json.signedURL}`;
}

export async function createPartUploadTarget(
  submissionId: string,
  partIndex: number,
  appUrl: string,
): Promise<{ uploadUrl: string; objectKey: string }> {
  const objectKey = recordingPartKey(submissionId, partIndex);

  const token = signUploadToken({
    submissionId,
    partIndex,
    exp: Date.now() + 3600_000,
  });
  const uploadUrl = `${appUrl}/api/submissions/${submissionId}/upload/part/${partIndex}?token=${token}`;
  return { uploadUrl, objectKey };
}

export async function writeLocalPart(
  submissionId: string,
  partIndex: number,
  data: Buffer,
): Promise<void> {
  const dir = path.join(LOCAL_UPLOAD_ROOT, submissionId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `part-${partIndex}.webm`), data);
}

async function readMergedParts(
  submissionId: string,
  partCount: number,
): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for (let i = 0; i < partCount; i++) {
    const partPath = path.join(
      LOCAL_UPLOAD_ROOT,
      submissionId,
      `part-${i}.webm`,
    );
    chunks.push(await readFile(partPath));
  }
  return Buffer.concat(chunks);
}

async function uploadBytesToSupabase(
  objectKey: string,
  data: Buffer,
  contentType: string,
): Promise<void> {
  const env = getServerEnv();
  const bucket = env.SUPABASE_STORAGE_BUCKET ?? "recordings";
  const res = await fetch(
    `${env.SUPABASE_URL}/storage/v1/object/${bucket}/${objectKey}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: new Uint8Array(data),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase upload failed: ${text}`);
  }
}

export async function assembleRecordingFromParts(
  submissionId: string,
  partCount: number,
): Promise<string> {
  const finalKey = recordingFinalKey(submissionId);
  const merged = await readMergedParts(submissionId, partCount);

  if (hasSupabaseConfig()) {
    await uploadBytesToSupabase(finalKey, merged, "video/webm");
    return finalKey;
  }

  const dir = path.join(LOCAL_UPLOAD_ROOT, submissionId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "recording.webm"), merged);
  return finalKey;
}

function signPlaybackToken(recordingKey: string, exp: number): string {
  const body = Buffer.from(JSON.stringify({ recordingKey, exp })).toString(
    "base64url",
  );
  const sig = createHmac("sha256", uploadTokenSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPlaybackToken(
  token: string,
  recordingKey: string,
): boolean {
  const [body, sig] = token.split(".");
  if (!body || !sig) return false;
  const expected = createHmac("sha256", uploadTokenSecret())
    .update(body)
    .digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return false;
    }
  } catch {
    return false;
  }
  let payload: { recordingKey: string; exp: number };
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString()) as {
      recordingKey: string;
      exp: number;
    };
  } catch {
    return false;
  }
  return payload.recordingKey === recordingKey && payload.exp >= Date.now();
}

export async function createPlaybackUrl(
  recordingKey: string,
  appUrl: string,
): Promise<string> {
  if (hasSupabaseConfig()) {
    return supabaseSignedReadUrl(recordingKey);
  }

  const token = signPlaybackToken(recordingKey, Date.now() + 900_000);
  return `${appUrl}/api/recordings/playback?key=${encodeURIComponent(recordingKey)}&token=${token}`;
}

export function finalRecordingKey(submissionId: string): string {
  return recordingFinalKey(submissionId);
}