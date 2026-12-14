import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-tf-border bg-tf-surface backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight text-tf-text">
          Trust Fund
        </Link>
        <nav className="flex gap-4 text-sm text-tf-muted">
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
    </header>
  );
}