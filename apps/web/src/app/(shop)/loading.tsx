export default function Loading() {
  return (
    <div role="status" aria-label="Memuat" className="animate-pulse space-y-6 py-4">
      <div className="h-40 rounded-2xl bg-abu-100" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="space-y-2"><div className="aspect-square rounded-xl bg-abu-100" /><div className="h-3 w-3/4 rounded bg-abu-100" /><div className="h-3 w-1/2 rounded bg-abu-100" /></div>
        ))}
      </div>
    </div>
  );
}
