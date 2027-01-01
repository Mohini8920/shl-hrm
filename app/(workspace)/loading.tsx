export default function WorkspaceLoading() {
  return (
    <main aria-label="Loading HRM records" className="mx-auto max-w-[1440px] animate-pulse px-5 py-7 sm:px-8 sm:py-9">
      <div className="h-3 w-32 rounded bg-[#e6e8ed]" />
      <div className="mt-4 h-8 w-56 rounded bg-[#e6e8ed]" />
      <div className="mt-2 h-4 w-72 max-w-full rounded bg-[#e6e8ed]" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="h-24 rounded-xl border border-[#e8eaf0] bg-white" />
        <div className="h-24 rounded-xl border border-[#e8eaf0] bg-white" />
      </div>
      <div className="mt-5 h-80 rounded-xl border border-[#e8eaf0] bg-white" />
    </main>
  );
}
