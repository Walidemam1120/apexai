export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" aria-busy="true">
      <div className="h-7 w-2/3 animate-pulse rounded-lg bg-ink-100" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-ink-100" />
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="card overflow-hidden">
            <div className="aspect-[4/5] w-full animate-pulse bg-ink-100" />
            <div className="space-y-2 p-3.5">
              <div className="h-3 w-3/4 animate-pulse rounded bg-ink-100" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-ink-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
