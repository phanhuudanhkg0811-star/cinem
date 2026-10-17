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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl p-5 sm:p-7 shadow-2xl text-center space-y-4 max-h-[92vh] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700"
      >
        {/* Close Button Top Right */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Icon */}
        <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-white">Đặt Vé & Giữ Chỗ Thành Công!</h3>
          <p className="text-xs text-slate-400 mt-1">
            Giả lập thanh toán hoàn tất (Mock Payment Fallback - NFR NF-R3)
          </p>
        </div>

        {/* E-Ticket Breakdown Card */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 text-left text-xs space-y-2 font-mono">
          <div className="flex justify-between border-b border-white/5 pb-2">
            <span className="text-slate-400">Mã đặt vé:</span>
            <span className="font-bold text-rose-400 tracking-wider">{bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Phim:</span>
            <span className="font-bold text-white text-right truncate max-w-[200px]">{movie.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Suất chiếu:</span>
            <span className="text-white">{showtime.time} • {showtime.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Rạp & Phòng:</span>
            <span className="text-white">{showtime.cinemaName} ({showtime.roomName})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Vị trí ghế:</span>
            <span className="font-bold text-emerald-400">
              {selectedSeats.map((s) => s.label).join(', ')}
            </span>
          </div>

          {/* F&B Items if selected */}
          {selectedCombos.length > 0 && (
            <div className="pt-2 border-t border-white/5 space-y-1">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                <Popcorn className="w-3.5 h-3.5" />
                <span>Combo Bắp Nước:</span>
              </div>
              {selectedCombos.map((combo) => (
                <div key={combo.id} className="flex justify-between pl-5 text-[11px] text-slate-300">
                  <span>
                    {combo.name} <strong className="text-white">x{combo.quantity}</strong>
                  </span>
                  <span className="text-amber-300">
                    {(combo.price * combo.quantity).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-white/5 font-bold">
            <span className="text-slate-300">Tổng thanh toán:</span>
            <span className="text-rose-400 text-sm font-black">{totalPrice.toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {/* QR Check-in Code Box */}
        <div className="p-3 bg-white rounded-2xl inline-block mx-auto shadow-inner">
          <div className="w-28 h-28 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white">
            <QrCode className="w-14 h-14 text-rose-500 mb-1" />
            <span className="text-[9px] font-mono text-slate-300 font-bold">QR CHECK-IN 1s</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Mã vé QR đã được lưu vào hệ thống. Bạn có thể xuất trình trực tiếp tại quầy hoặc máy quét rạp.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              if (onFinish) onFinish();
              navigate('/my-tickets');
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-xs bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <Ticket className="w-4 h-4 text-rose-400" />
            <span>Ví Vé Của Tôi</span>
          </button>

          <button
            type="button"
            onClick={onFinish}
            className="flex-1 py-2.5 rounded-xl font-bold text-xs bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30"
          >
            Về Trang Chủ
          </button>
        </div>
      </motion.div>
    </div>
  );
}
