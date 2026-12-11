export default function AdminLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat halaman admin">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-xl bg-[#E5E9F2]" />
          <div className="h-4 w-80 max-w-[75vw] animate-pulse rounded-lg bg-[#ECEFF6]" />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D2DBFA] bg-white px-4 py-2 text-xs font-bold text-[#1B2CC1] shadow-2xs">
          <span className="inline-flex items-center gap-1" aria-hidden="true">
            <span className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]" />
            <span
              className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]"
              style={{ animationDelay: "150ms" }}
            />
            <span
              className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]"
              style={{ animationDelay: "300ms" }}
            />
          </span>
          <span>Memuat data...</span>
        </div>
      </div>

      {/* KPI Cards Shimmer */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[20px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]"
          >
            <div className="h-3.5 w-24 animate-pulse rounded bg-[#EEF1F7]" />
            <div className="mt-3 h-7 w-28 animate-pulse rounded-lg bg-[#E5E9F2]" />
            <div className="mt-2 h-3 w-20 animate-pulse rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>

      {/* Main Split Panel Shimmer */}
      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <div className="space-y-3 rounded-[22px] border border-[#E8EBF1] bg-white p-5">
          <div className="h-10 w-full animate-pulse rounded-full bg-[#F1F4F9]" />
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 w-full animate-pulse rounded-2xl bg-[#F7F8FB]" />
          ))}
        </div>
        <div className="space-y-3 rounded-[22px] border border-[#E8EBF1] bg-white p-5">
          <div className="h-5 w-40 animate-pulse rounded-lg bg-[#E5E9F2]" />
          <div className="h-24 w-full animate-pulse rounded-2xl bg-[#F7F8FB]" />
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-10 animate-pulse rounded-xl bg-[#F7F8FB]" />
            <div className="h-10 animate-pulse rounded-xl bg-[#F7F8FB]" />
          </div>
          <div className="h-24 w-full animate-pulse rounded-xl bg-[#F7F8FB]" />
          <div className="h-11 w-full animate-pulse rounded-full bg-[#EEF1FD]" />
        </div>
      </div>
    </div>
  );
}
