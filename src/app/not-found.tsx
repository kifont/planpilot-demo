import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">
        This page or demo customer does not exist.{" "}
        <Link href="/account" className="text-accent underline">
          Open a demo account
        </Link>
      </p>
    </div>
  );
}
