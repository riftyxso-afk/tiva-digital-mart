export default function StorefrontLoading() {
  return (
    <div className="section-shell py-6 sm:py-8" aria-busy="true" aria-label="Memuat halaman">
      {/* Subtle Top Loading Pill */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-6 w-48 animate-pulse rounded-lg bg-[#E5E9F2]" />
          <div className="h-3.5 w-72 max-w-[70vw] animate-pulse rounded-md bg-[#EEF1F7]" />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D2DBFA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1B2CC1] shadow-2xs">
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
          <span>Memuat...</span>
        </div>
      </div>

      {/* Main Content Skeleton Card */}
      <div className="rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-2xs sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <div className="h-44 animate-pulse rounded-2xl bg-gradient-to-r from-[#EEF1F7] via-[#F6F8FC] to-[#EEF1F7] sm:h-56" />
          <div className="space-y-3">
            <div className="h-6 w-3/4 animate-pulse rounded-lg bg-[#E5E9F2]" />
            <div className="h-4 w-full animate-pulse rounded-md bg-[#EEF1F7]" />
            <div className="h-4 w-5/6 animate-pulse rounded-md bg-[#EEF1F7]" />
            <div className="grid grid-cols-2 gap-2.5 pt-3">
              <div className="h-11 animate-pulse rounded-xl bg-[#EEF1FD]" />
              <div className="h-11 animate-pulse rounded-xl bg-[#E5E9F2]" />
            </div>
          </div>
        </div>
      </div>

      {/* Product Grid Skeleton */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-xl border border-[#EAECEF] bg-white p-3"
          >
            <div className="aspect-square w-full animate-pulse rounded-lg bg-[#EEF1F7]" />
            <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-[#E5E9F2]" />
            <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-[#EEF1FD]" />
            <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5">
              <div className="h-3.5 w-12 animate-pulse rounded bg-[#EEF1F7]" />
              <div className="h-7 w-7 animate-pulse rounded-lg bg-[#EEF1F7]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
