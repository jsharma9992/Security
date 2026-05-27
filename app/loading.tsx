export default function Loading() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-white via-[rgba(245,146,27,0.04)] to-white" />
      <div className="absolute top-[-10%] left-[-10%] w-[360px] h-[360px] rounded-full bg-[rgba(245,146,27,0.08)] blur-[120px] animate-float" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[420px] h-[420px] rounded-full bg-[rgba(255,107,53,0.06)] blur-[140px] animate-float" />

      <div className="relative z-10 flex flex-col items-center gap-4 px-6 py-8 rounded-[28px] glass-card shadow-[0_18px_55px_rgba(15,23,42,0.08)] animate-slideUp">
        <div className="relative w-14 h-14">
          <div className="absolute inset-0 rounded-full border-4 border-[rgba(245,146,27,0.15)]" />
          <div className="absolute inset-0 rounded-full border-4 border-t-[#F5921B] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-slate-900">Loading page</p>
          <p className="text-sm text-slate-600 mt-1">Please wait a moment...</p>
        </div>
      </div>
    </div>
  )
}
