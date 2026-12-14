import { getPublicEnv } from "@/lib/env";

export function explorerTxUrl(signature: string): string {
  const cluster = getPublicEnv().NEXT_PUBLIC_SOLANA_CLUSTER;
  const base = "https://explorer.solana.com/tx/";
  if (cluster === "mainnet-beta") {
    return `${base}${signature}`;
  }
  return `${base}${signature}?cluster=${cluster}`;
}