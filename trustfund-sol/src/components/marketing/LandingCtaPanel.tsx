"use client";

import { WalletSignIn } from "@/components/auth/WalletSignIn";

export function LandingCtaPanel() {
  return (
    <div className="tf-card-elevated space-y-4 p-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-tf-text">Connect wallet</h2>
        <p className="text-sm text-tf-muted text-pretty">
          Phantom or Solflare on Solana. Sign in to post studies or record sessions.
        </p>
      </div>
      <WalletSignIn />
    </div>
  );
}