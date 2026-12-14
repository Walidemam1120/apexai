export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8" aria-busy="true">
      <div className="h-6 w-1/3 animate-pulse rounded-lg bg-ink-100" />
      <div className="mt-5 space-y-3">
      <div className="card h-20 w-full animate-pulse bg-ink-100" />
      <div className="card h-20 w-full animate-pulse bg-ink-100" />
      <div className="card h-20 w-full animate-pulse bg-ink-100" />
      </div>
    </div>
  );
}
