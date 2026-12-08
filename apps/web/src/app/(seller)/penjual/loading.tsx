export default function Loading() {
  return (
    <div role="status" aria-label="Memuat" className="animate-pulse space-y-4">
      <div className="h-8 w-48 rounded bg-abu-100" />
      <div className="h-24 rounded-xl bg-abu-100" />
      <div className="h-64 rounded-xl bg-abu-100" />
    </div>
  );
}
