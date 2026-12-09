"use client";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12 sm:px-8">
      <section className="rounded-xl border border-red-200 bg-red-50 p-5">
        <h1 className="text-sm font-semibold text-red-950">HRM page could not be loaded</h1>
        <p className="mt-1 text-sm leading-6 text-red-900">An unexpected error occurred. Try again, or contact an administrator if it continues.</p>
        {error.digest && <p className="mt-2 text-xs text-red-800">Reference: {error.digest}</p>}
        <button className="mt-4 h-9 rounded-lg bg-white px-4 text-xs font-semibold text-red-900 ring-1 ring-red-200 hover:bg-red-100" onClick={reset} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
