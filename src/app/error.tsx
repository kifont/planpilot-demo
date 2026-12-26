"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-3 text-muted">
        We could not load this page.{" "}
        <button type="button" onClick={retry} className="text-accent underline">
          Try again
        </button>
      </p>
    </div>
  );
}
