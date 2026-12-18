import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-tf-border bg-tf-surface/80">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-tf-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-medium text-tf-text">Trust Fund</span>
          <span className="mx-2 text-tf-border">·</span>
          USDC user testing on Solana
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer">
          <Link href="/how-it-works" className="hover:text-tf-text">
            How it works
          </Link>
          <Link href="/tester" className="hover:text-tf-text">
            Tester
          </Link>
          <Link href="/brand" className="hover:text-tf-text">
            Brand
          </Link>
          <Link href="/dashboard" className="hover:text-tf-text">
            Dashboard
          </Link>
        </nav>
      </div>
    </footer>
  );
}