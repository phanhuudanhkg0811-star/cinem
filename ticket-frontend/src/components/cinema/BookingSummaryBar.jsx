import { Ticket, ArrowRight } from 'lucide-react';

export default function BookingSummaryBar({
  selectedSeats,
  totalPrice,
  isDisabled,
  onProceed,
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-gray-200 backdrop-blur-md shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Selected seats info */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div>
            <span className="text-xs text-gray-500 block font-bold uppercase tracking-tight">
              Ghế đang chọn ({selectedSeats.length}/8):
            </span>
            <div className="text-sm font-bold text-gray-900 flex flex-wrap gap-1.5 mt-1 min-h-[24px] items-center">
              {selectedSeats.length === 0 ? (
                <span className="text-gray-400 text-xs font-medium">
                  Vui lòng chọn vị trí ghế mong muốn trên sơ đồ
                </span>
              ) : (
                selectedSeats.map((s) => (
                  <span
                    key={s.id}
                    className="px-2 py-0.5 rounded bg-orange-100 text-[#f26b38] font-mono text-xs font-black border border-orange-200"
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
            <span className="text-xs text-gray-500 block font-semibold">Tổng tiền vé:</span>
            <span className="text-lg sm:text-2xl font-black text-[#f26b38] font-mono">
              {totalPrice.toLocaleString('vi-VN')} đ
            </span>
          </div>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || isDisabled}
            onClick={onProceed}
            className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-xs sm:text-sm bg-[#f26b38] hover:bg-[#d9531e] active:scale-95 text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all shadow-md shadow-orange-500/25 uppercase tracking-wide"
          >
            <Ticket className="w-4 h-4" />
            <span>Tiếp Tục (Bắp Nước)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
