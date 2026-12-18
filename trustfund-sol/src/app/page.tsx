import Link from "next/link";

import { WalletSignIn } from "@/components/auth/WalletSignIn";

export default function HomePage() {
  return (
    <div className="grid gap-10 md:grid-cols-2 md:items-center">
      <div className="space-y-4">
        <p className="text-sm font-medium uppercase tracking-widest text-tf-accent">
          Solana USDC · Devnet first
        </p>
        <h1 className="text-4xl font-semibold leading-tight text-tf-text">
          Remote user tests, funded in USDC.
        </h1>
        <p className="text-tf-muted">
          Phase 1 foundation. Full landing and tester UI polish waits on UX competitive
          research in project Context. Connect a wallet and sign in to persist your address.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-tf-muted">
          <li>Unmoderated screen + mic recordings (later phases)</li>
          <li>Per-study vaults, not omnibus custody (see money map)</li>
          <li>Phantom or Solflare on devnet</li>
        </ul>
        <p className="text-sm">
          <Link href="/how-it-works" className="text-tf-accent hover:text-tf-accent-dim">
            How study USDC is held and paid out
          </Link>
        </p>
      </div>
      <div className="tf-card">
        <WalletSignIn />
      </div>
    </div>
  );
}