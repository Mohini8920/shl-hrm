export default function LeavesLoading() {
  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-8 sm:py-9">
      <div className="h-8 w-52 animate-pulse rounded-lg bg-[#e7e8ee]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div className="h-28 animate-pulse rounded-xl bg-white" key={i} />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-white" />
    </main>
  );
}
