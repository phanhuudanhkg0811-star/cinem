import { Ticket, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export default function BookingSummaryBar({
  selectedSeats,
  totalPrice,
  isDisabled,
  onProceed,
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 glass-panel border-t border-white/10 bg-slate-950/95 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Selected seats info */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">
              Ghế đã chọn ({selectedSeats.length}/8):
            </span>
            <div className="text-sm font-bold text-white flex flex-wrap gap-1 mt-0.5">
              {selectedSeats.length === 0 ? (
                <span className="text-slate-500 italic text-xs">
                  Vui lòng bấm chọn ghế trên sơ đồ
                </span>
              ) : (
                selectedSeats.map((s) => (
                  <span
                    key={s.id}
                    className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-xs border border-rose-500/30"
                  >
                    {s.label}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Total Price & Shimmer Action Button */}
        <div className="flex items-center gap-5 w-full sm:w-auto justify-between sm:justify-end">
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block font-medium">Tạm tính:</span>
            <span className="text-xl sm:text-2xl font-black text-rose-400 tracking-tight">
              {totalPrice.toLocaleString('vi-VN')} đ
            </span>
          </div>

          <motion.button
            type="button"
            disabled={selectedSeats.length === 0 || isDisabled}
            onClick={onProceed}
            whileHover={selectedSeats.length > 0 && !isDisabled ? { scale: 1.03 } : {}}
            whileTap={selectedSeats.length > 0 && !isDisabled ? { scale: 0.96 } : {}}
            className="relative overflow-hidden group flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 text-white shadow-lg shadow-rose-600/35 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {/* Shimmer sweep effect */}
            <span className="pointer-events-none absolute top-0 -left-full w-full h-full bg-gradient-to-r from-transparent via-white/25 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />

            <Ticket className="w-4 h-4" />
            <span>Tiếp Tục Thanh Toán</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
