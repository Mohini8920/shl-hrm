export default function EmployeesLoading() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="animate-pulse space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-3 w-36 rounded bg-slate-200/80" />
            <div className="h-8 w-64 rounded-lg bg-slate-200/90" />
            <div className="h-4 w-80 max-w-full rounded bg-slate-200/70" />
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-28 rounded-xl bg-slate-200/80" />
            <div className="h-10 w-36 rounded-xl bg-slate-200/90" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200/80 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-slate-100" />
                <div className="h-4 w-12 rounded-full bg-slate-100" />
              </div>
              <div className="mt-4 h-7 w-14 rounded bg-slate-200/80" />
              <div className="mt-2 h-3.5 w-24 rounded bg-slate-100" />
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-52 rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-7" />
          <div className="h-52 rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5" />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex flex-wrap gap-3">
            <div className="h-10 flex-1 min-w-56 rounded-xl bg-slate-100" />
            <div className="h-10 w-36 rounded-xl bg-slate-100" />
            <div className="h-10 w-36 rounded-xl bg-slate-100" />
            <div className="h-10 w-36 rounded-xl bg-slate-100" />
          </div>
          <div className="mt-5 space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 rounded-xl border border-slate-100 p-3.5"
              >
                <div className="h-10 w-10 shrink-0 rounded-full bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 rounded bg-slate-200/80" />
                  <div className="h-3 w-32 rounded bg-slate-100" />
                </div>
                <div className="hidden h-6 w-24 rounded-full bg-slate-100 sm:block" />
                <div className="hidden h-6 w-20 rounded-full bg-slate-100 md:block" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
