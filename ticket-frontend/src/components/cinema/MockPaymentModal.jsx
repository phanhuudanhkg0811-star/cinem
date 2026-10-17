import { motion } from 'motion/react';
import { CheckCircle2, QrCode, X, Popcorn, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function MockPaymentModal({
  isOpen,
  bookingCode,
  movie,
  showtime,
  selectedSeats = [],
  selectedCombos = [],
  totalPrice,
  onClose,
  onFinish,
}) {
  const navigate = useNavigate();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-md bg-[#13151b] border border-white/10 rounded-2xl p-6 shadow-2xl text-center space-y-4 max-h-[92vh] overflow-y-auto"
      >
        {/* Close Button Top Right */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Icon */}
        <div className="w-12 h-12 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-600/40 flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-6 h-6" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-white">Thanh Toán Thành Công</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Vé điện tử của bạn đã được xác nhận và lưu vào hệ thống
          </p>
        </div>

        {/* E-Ticket Breakdown Card */}
        <div className="p-4 rounded-xl bg-[#191c24] border border-white/[0.06] text-left text-xs space-y-2">
          <div className="flex justify-between border-b border-white/[0.06] pb-2">
            <span className="text-zinc-400">Mã đặt vé:</span>
            <span className="font-mono font-bold text-red-500 tracking-wider">{bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Phim:</span>
            <span className="font-semibold text-white text-right truncate max-w-[200px]">{movie.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Suất chiếu:</span>
            <span className="text-zinc-200">{showtime.time} • {showtime.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Rạp & Phòng:</span>
            <span className="text-zinc-200">{showtime.cinemaName} ({showtime.roomName})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Vị trí ghế:</span>
            <span className="font-semibold text-emerald-400">
              {selectedSeats.map((s) => s.label).join(', ')}
            </span>
          </div>

          {/* F&B Items if selected */}
          {selectedCombos.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06] space-y-1">
              <div className="flex items-center gap-1.5 text-amber-400 font-medium">
                <Popcorn className="w-3.5 h-3.5" />
                <span>Bắp nước:</span>
              </div>
              {selectedCombos.map((combo) => (
                <div key={combo.id} className="flex justify-between pl-5 text-[11px] text-zinc-300">
                  <span>
                    {combo.name} <strong className="text-white">x{combo.quantity}</strong>
                  </span>
                  <span className="text-amber-300 font-mono">
                    {(combo.price * combo.quantity).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-white/[0.06] font-bold">
            <span className="text-zinc-300">Tổng thanh toán:</span>
            <span className="text-white text-sm font-black font-mono">{totalPrice.toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {/* QR Check-in Code Box */}
        <div className="p-3 bg-white rounded-xl inline-block mx-auto border border-zinc-300">
          <div className="w-28 h-28 bg-black rounded-lg flex flex-col items-center justify-center text-white">
            <QrCode className="w-16 h-16 text-red-600 mb-0.5" />
            <span className="text-[9px] font-mono text-zinc-300 font-bold tracking-wider">QUÉT VÀO RẠP</span>
          </div>
        </div>

        <p className="text-[11px] text-zinc-400">
          Xuất trình mã QR này tại cổng soát vé rạp chiếu để vào phòng xem phim.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              if (onFinish) onFinish();
              navigate('/my-tickets');
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg font-bold text-xs bg-[#222634] text-zinc-200 hover:bg-[#2b3042] hover:text-white transition-colors cursor-pointer"
          >
            <Ticket className="w-4 h-4 text-red-500" />
            <span>Ví Vé Của Tôi</span>
          </button>

          <button
            type="button"
            onClick={onFinish}
            className="flex-1 py-2.5 rounded-lg font-bold text-xs bg-red-600 text-white hover:bg-red-500 active:bg-red-700 transition-colors cursor-pointer"
          >
            Về Trang Chủ
          </button>
        </div>
      </motion.div>
    </div>
  );
}
