import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-tf-border bg-tf-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight text-tf-text focus-tf rounded">
          Trust Fund
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-sm text-tf-muted">
          <Link href="/how-it-works" className="rounded hover:text-tf-text focus-tf">
            How it works
          </Link>
          <Link href="/tester" className="rounded hover:text-tf-text focus-tf">
            Tester
          </Link>
          <Link href="/brand" className="rounded hover:text-tf-text focus-tf">
            Brand
          </Link>
          <Link href="/dashboard" className="rounded text-tf-text hover:text-tf-accent focus-tf">
            Dashboard
          </Link>
        </nav>
      </div>
    </header>
  );
}