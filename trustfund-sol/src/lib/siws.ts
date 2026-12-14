import { randomBytes } from "crypto";

import bs58 from "bs58";
import nacl from "tweetnacl";
import { PublicKey } from "@solana/web3.js";

import { getPublicEnv } from "./env";
import { assertWalletAddress } from "./solana";

const NONCE_TTL_MS = 10 * 60 * 1000;

export function createNonceValue(): string {
  return randomBytes(16).toString("hex");
}

export function nonceExpiresAt(): Date {
  return new Date(Date.now() + NONCE_TTL_MS);
}

export function buildSiwsMessage(wallet: string, nonce: string, issuedAt: string): string {
  const { NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SOLANA_CLUSTER } = getPublicEnv();
  const domain = new URL(NEXT_PUBLIC_APP_URL).host;

  return [
    `${domain} wants you to sign in with your Solana account:`,
    wallet,
    "",
    "Statement: Sign in to Trust Fund.",
    `URI: ${NEXT_PUBLIC_APP_URL}`,
    "Version: 1",
    `Chain ID: solana:${NEXT_PUBLIC_SOLANA_CLUSTER}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt}`,
  ].join("\n");
}

export function verifySiwsSignature(
  wallet: string,
  message: string,
  signatureBase58: string,
): boolean {
  assertWalletAddress(wallet);
  const pubkey = new PublicKey(wallet);
  const messageBytes = new TextEncoder().encode(message);
  const signatureBytes = bs58.decode(signatureBase58);
  return nacl.sign.detached.verify(messageBytes, signatureBytes, pubkey.toBytes());
}