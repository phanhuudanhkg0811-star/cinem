import { motion } from 'motion/react';
import { CheckCircle2, QrCode, X } from 'lucide-react';

export default function MockPaymentModal({
  isOpen,
  bookingCode,
  movie,
  showtime,
  selectedSeats,
  totalPrice,
  onClose,
  onFinish,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-4"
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
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-xl font-extrabold text-white">Đặt Vé & Giữ Chỗ Thành Công!</h3>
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
          <div className="flex justify-between pt-2 border-t border-white/5 font-bold">
            <span className="text-slate-300">Tổng thanh toán:</span>
            <span className="text-rose-400 text-sm">{totalPrice.toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {/* QR Check-in Code Box */}
        <div className="p-3 bg-white rounded-2xl inline-block mx-auto shadow-inner">
          <div className="w-32 h-32 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-white">
            <QrCode className="w-16 h-16 text-rose-500 mb-1" />
            <span className="text-[9px] font-mono text-slate-300 font-bold">QR CHECK-IN 1s</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Mã vé QR đã được lưu vào hệ thống. Bạn có thể xuất trình trực tiếp tại cổng soát vé rạp.
        </p>

        <button
          type="button"
          onClick={onFinish}
          className="w-full py-3 rounded-xl font-bold text-sm bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30"
        >
          Về Trang Chủ
        </button>
      </motion.div>
    </div>
  );
}
