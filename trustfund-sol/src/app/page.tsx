import type { Metadata } from "next";
import Link from "next/link";

import { LandingCtaPanel } from "@/components/marketing/LandingCtaPanel";
import { VaultHeroVisual } from "@/components/marketing/VaultHeroVisual";
import { VaultIsolationDiagram } from "@/components/marketing/VaultIsolationDiagram";

export const metadata: Metadata = {
  title: "Trust Fund | USDC usability studies on Solana",
  description:
    "Crypto brands fund unmoderated user tests in isolated USDC vaults. Testers record screen and mic sessions and get paid when brands approve.",
};

const steps = [
  {
    title: "Brand funds a study",
    body: "Post tasks and move USDC from your wallet into that study's on-chain vault. No pooled treasury.",
  },
  {
    title: "Tester records the session",
    body: "Connect a wallet, share screen and microphone, and walk through your prototype or live URL.",
  },
  {
    title: "Review, then payout",
    body: "Watch recordings in the app. Approve submissions and USDC leaves the vault to the tester. Platform fee on payout only.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="landing-page space-y-24 pb-8">
      <section className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-16">
        <div className="space-y-6 min-w-0">
          <p className="text-sm text-tf-muted">
            Solana-native · USDC · Per-study vaults
          </p>
          <h1 className="max-w-xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-tf-text sm:text-5xl">
            User research money that stays in its lane.
          </h1>
          <p className="max-w-lg text-pretty text-lg text-tf-muted">
            Trust Fund is a two-sided market for unmoderated remote tests. Brands lock study
            budgets in isolated vaults. Testers ship screen and mic recordings and earn USDC when
            you approve.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/brand/studies/new" className="tf-btn-primary focus-tf">
              Post a study
            </Link>
            <Link href="/tester" className="tf-btn-secondary focus-tf">
              Explore studies
            </Link>
            <Link href="/how-it-works" className="text-sm text-tf-muted hover:text-tf-accent focus-tf rounded px-1">
              How it works
            </Link>
          </div>
        </div>
        <div className="space-y-6">
          <VaultHeroVisual />
          <LandingCtaPanel />
        </div>
      </section>

      <section aria-labelledby="audiences-heading" className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <h2 id="audiences-heading" className="text-2xl font-semibold tracking-tight text-tf-text">
            Built for brands and testers
          </h2>
          <p className="text-tf-muted text-pretty">
            Same chain, same USDC rails, different jobs. Pick the path that matches your wallet.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <article className="tf-card-elevated flex flex-col gap-4 p-6">
            <h3 className="text-lg font-semibold text-tf-text">For brands</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm text-tf-muted">
              <li>Fund each usability study into its own vault, not a shared slush fund.</li>
              <li>Review screen and microphone recordings before any payout.</li>
              <li>Transparent platform fee charged on payout, not on deposit.</li>
            </ul>
            <div className="mt-auto pt-2">
              <Link href="/brand" className="tf-btn-secondary focus-tf inline-flex">
                Brand dashboard
              </Link>
            </div>
          </article>
          <article className="tf-card-elevated flex flex-col gap-4 p-6">
            <h3 className="text-lg font-semibold text-tf-text">For testers</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm text-tf-muted">
              <li>Connect a Solana wallet and browse open studies.</li>
              <li>Record desktop sessions with browser screen and mic capture.</li>
              <li>Receive USDC when the brand approves your submission.</li>
            </ul>
            <div className="mt-auto pt-2">
              <Link href="/tester" className="tf-btn-secondary focus-tf inline-flex">
                Tester feed
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="steps-heading" className="space-y-8">
        <h2 id="steps-heading" className="text-2xl font-semibold tracking-tight text-tf-text">
          How a study runs
        </h2>
        <ol className="grid list-none gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.title} className="tf-card space-y-2 p-5">
              <h3 className="text-base font-semibold text-tf-text">{step.title}</h3>
              <p className="text-sm text-tf-muted text-pretty">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="vault-heading" className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <h2 id="vault-heading" className="text-2xl font-semibold tracking-tight text-tf-text">
            Vault safety, not vibes
          </h2>
          <p className="text-tf-muted text-pretty">
            Study budgets sit in program-controlled token accounts you can verify on a Solana
            explorer. We do not commingle brand deposits in an omnibus hot wallet.
          </p>
        </div>
        <VaultIsolationDiagram />
        <p className="text-sm text-tf-muted">
          <Link href="/how-it-works" className="text-tf-accent hover:text-tf-accent-dim focus-tf rounded">
            Read the full money map
          </Link>
        </p>
      </section>

      <section
        aria-labelledby="trust-heading"
        className="tf-card-elevated flex flex-col gap-4 border-tf-accent/30 p-8 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-2">
          <h2 id="trust-heading" className="text-xl font-semibold text-tf-text">
            Social proof
          </h2>
          <p className="text-sm text-tf-muted">Logo wall and case studies: coming soon.</p>
        </div>
        <Link href="/dashboard" className="tf-btn-primary focus-tf shrink-0">
          Open dashboard
        </Link>
      </section>
    </div>
  );
}