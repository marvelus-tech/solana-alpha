import { randomBytes } from "crypto";

export function generateChainStudyId(): Buffer {
  return randomBytes(16);
}

export function chainStudyIdToHex(id: Buffer | Uint8Array): string {
  return Buffer.from(id).toString("hex");
}

export function hexToChainStudyId(hex: string): Uint8Array {
  const buf = Buffer.from(hex, "hex");
  if (buf.length !== 16) {
    throw new Error("chain study id must be 16 bytes");
  }
  return new Uint8Array(buf);
}