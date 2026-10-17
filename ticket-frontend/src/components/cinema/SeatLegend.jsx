export default function SeatLegend({ priceStandard, priceVip, priceCouple }) {
  return (
    <div className="max-w-3xl mx-auto px-4 mt-4">
      <div className="glass-panel rounded-2xl p-4 border border-white/5 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-slate-800 border border-white/10" />
          <span>Ghế Thường ({((priceStandard || 90000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-amber-950/60 border border-amber-500/50 text-amber-400" />
          <span>Ghế VIP ({((priceVip || 120000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-7 h-5 rounded-md bg-rose-950/50 border border-rose-500/50 text-rose-400" />
          <span>Ghế Đôi ({((priceCouple || 240000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-rose-600 border border-rose-400" />
          <span>Đang Chọn</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-slate-950 border border-white/5 opacity-50" />
          <span>Đã Bán</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-amber-500/20 border border-amber-500/40 animate-pulse" />
          <span>Đang Giữ (Redis)</span>
        </div>
      </div>
    </div>
  );
}
