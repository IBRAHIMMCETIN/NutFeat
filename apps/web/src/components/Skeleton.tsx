/** Şampanya-krem shimmer iskeletleri: spinner yerine yüklenen kartların birebir şeklini alır. */

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function KpiSkeleton() {
  return (
    <div className="card px-6 py-5" aria-hidden>
      <div className="flex items-start justify-between">
        <Bone className="h-4 w-28" />
        <Bone className="h-8 w-8 rounded-lg" />
      </div>
      <Bone className="mt-4 h-12 w-24" />
      <Bone className="mt-3 h-3 w-40" />
    </div>
  );
}

export function ReviewCardSkeleton() {
  return (
    <div
      className="grid gap-5 rounded-2xl border border-hairline bg-ivory/70 p-5 md:grid-cols-[180px_1fr_260px]"
      aria-hidden
    >
      <div className="flex flex-col items-center gap-2 md:items-start">
        <Bone className="h-14 w-14 rounded-full" />
        <Bone className="h-5 w-28" />
        <Bone className="h-3 w-20" />
      </div>
      <div className="flex gap-4">
        <Bone className="h-36 w-36 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Bone className="h-7 w-28" />
          <Bone className="h-3 w-56" />
          <Bone className="mt-4 h-4 w-full" />
          <Bone className="h-4 w-4/5" />
          <Bone className="h-4 w-3/5" />
        </div>
      </div>
      <div className="space-y-3">
        <Bone className="h-28 w-full rounded-xl" />
        <Bone className="h-20 w-full rounded-xl" />
        <div className="flex gap-2">
          <Bone className="h-10 flex-1 rounded-xl" />
          <Bone className="h-10 flex-1 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 4, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className="border-b border-hairline/60 last:border-0" aria-hidden>
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} className="py-3.5 pr-6">
              {c === 0 ? (
                <div className="flex items-center gap-3">
                  <Bone className="h-8 w-8 rounded-full" />
                  <Bone className="h-4 w-28" />
                </div>
              ) : (
                <Bone className="h-4 w-24" />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ClientCardSkeleton() {
  return (
    <div className="card p-5" aria-hidden>
      <div className="flex items-center gap-4">
        <Bone className="h-14 w-14 rounded-full" />
        <div className="flex-1 space-y-2">
          <Bone className="h-5 w-32" />
          <Bone className="h-3 w-16" />
        </div>
        <Bone className="h-9 w-14" />
      </div>
      <Bone className="mt-4 h-1.5 w-full" />
      <div className="mt-4 flex gap-5">
        <Bone className="h-3 w-16" />
        <Bone className="h-3 w-16" />
        <Bone className="ml-auto h-3 w-20" />
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="card divide-y divide-hairline" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-6 py-4">
          <Bone className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-40" />
            <Bone className="h-3 w-72" />
          </div>
          <Bone className="h-9 w-24 rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Bone className="h-3 w-32" />
      <Bone className="h-10 w-80" />
      <div className="grid gap-5 md:grid-cols-3">
        <KpiSkeleton />
        <KpiSkeleton />
        <KpiSkeleton />
      </div>
    </div>
  );
}
