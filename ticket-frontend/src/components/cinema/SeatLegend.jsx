export default function SeatLegend({ priceStandard, priceVip, priceCouple }) {
  return (
    <div className="max-w-3xl mx-auto px-4 mt-4">
      <div className="bg-[#12141a] rounded-xl p-3 border border-white/[0.06] flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-zinc-300">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-[#1e222e] border border-white/10" />
          <span>Thường ({((priceStandard || 90000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-amber-950/60 border border-amber-600/50" />
          <span>VIP ({((priceVip || 120000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-6 h-4 rounded bg-rose-950/60 border border-rose-600/50" />
          <span>Ghế Đôi ({((priceCouple || 240000) / 1000).toFixed(0)}k)</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-600" />
          <span>Đang Chọn</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-zinc-900 border border-white/5 opacity-40" />
          <span>Đã Bán</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-amber-500/20 border border-amber-500/40" />
          <span>Đang Giữ Chỗ</span>
        </div>
      </div>
    </div>
  );
}
