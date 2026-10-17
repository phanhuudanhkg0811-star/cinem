import { Ticket } from 'lucide-react';

export default function BookingSummaryBar({
  selectedSeats,
  totalPrice,
  isDisabled,
  onProceed,
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0e1015]/95 border-t border-white/[0.08] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Selected seats info */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div>
            <span className="text-[11px] text-zinc-400 block font-medium">
              Ghế đã chọn ({selectedSeats.length}/8):
            </span>
            <div className="text-sm font-bold text-white flex flex-wrap gap-1 mt-0.5 min-h-[22px] items-center">
              {selectedSeats.length === 0 ? (
                <span className="text-zinc-500 text-xs font-normal">
                  Vui lòng chọn ghế trên sơ đồ
                </span>
              ) : (
                selectedSeats.map((s) => (
                  <span
                    key={s.id}
                    className="px-2 py-0.5 rounded bg-[#1e2230] text-zinc-200 font-mono text-xs border border-white/10"
                  >
                    {s.label}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Total Price & Action Button */}
        <div className="flex items-center gap-5 w-full sm:w-auto justify-between sm:justify-end">
          <div className="text-right">
            <span className="text-[11px] text-zinc-400 block font-medium">Tạm tính:</span>
            <span className="text-lg sm:text-xl font-black text-white font-mono">
              {totalPrice.toLocaleString('vi-VN')} đ
            </span>
          </div>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || isDisabled}
            onClick={onProceed}
            className="flex items-center gap-1.5 px-6 py-2.5 rounded-lg font-bold text-xs sm:text-sm bg-red-600 hover:bg-red-500 active:bg-red-700 text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-sm"
          >
            <Ticket className="w-4 h-4" />
            <span>Tiếp Tục Thanh Toán</span>
          </button>
        </div>
      </div>
    </div>
  );
}
