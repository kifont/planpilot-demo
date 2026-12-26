import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="font-semibold tracking-tight">
          PlanPilot
          <span className="ml-2 hidden font-normal text-muted sm:inline">for Northwind Notes</span>
        </Link>
        <nav className="flex gap-5 text-sm">
          <Link href="/#plans" className="hover:text-accent">
            Plans
          </Link>
          <Link href="/account" className="hover:text-accent">
            Account
          </Link>
        </nav>
      </div>
    </header>
  );
}
