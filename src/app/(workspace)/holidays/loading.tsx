export default function HolidaysLoading() {
  return (
    <main
      aria-label="Loading holiday calendar"
      className="mx-auto max-w-[1440px] animate-pulse px-5 py-7 sm:px-8 sm:py-9"
    >
      <div className="h-32 rounded-3xl border border-white/85 bg-white/75 p-6 shadow-sm backdrop-blur-xl" />

      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            className="h-36 rounded-3xl border border-white/85 bg-white/75 shadow-sm backdrop-blur-xl"
            key={index}
          />
        ))}
      </div>

      <div className="mt-5 h-24 rounded-3xl border border-white/85 bg-white/75 shadow-sm backdrop-blur-xl" />

      <div className="mt-5 h-[560px] rounded-3xl border border-white/85 bg-white/75 p-6 shadow-sm backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="h-7 w-48 rounded-xl bg-[#e6e9f2]" />
          <div className="h-9 w-40 rounded-2xl bg-[#eceff6]" />
        </div>
        <div className="mt-6 grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, index) => (
            <div className="h-20 rounded-2xl bg-[#f1f3f8]" key={index} />
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="h-60 rounded-3xl border border-white/85 bg-white/75 shadow-sm backdrop-blur-xl" />
        <div className="h-60 rounded-3xl border border-white/85 bg-white/75 shadow-sm backdrop-blur-xl" />
      </div>
    </main>
  );
}
