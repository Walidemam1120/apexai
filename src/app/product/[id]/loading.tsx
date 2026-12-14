export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8" aria-busy="true">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card aspect-[4/5] w-full animate-pulse bg-ink-100" />
        <div className="space-y-4">
          <div className="h-7 w-4/5 animate-pulse rounded-lg bg-ink-100" />
          <div className="h-5 w-1/3 animate-pulse rounded bg-ink-100" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-ink-100" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-ink-100" />
        </div>
      </div>
    </div>
  );
}
