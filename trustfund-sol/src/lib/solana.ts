import { address } from "@solana/kit";
import { createSolanaRpc } from "@solana/kit";

import { getServerEnv } from "./env";

export function assertWalletAddress(wallet: string): string {
  return String(address(wallet));
}

export function createRpc() {
  const { SOLANA_RPC_URL } = getServerEnv();
  return createSolanaRpc(SOLANA_RPC_URL as `${string}://${string}`);
}

export function getUsdcMint(): string {
  return getServerEnv().USDC_MINT;
}