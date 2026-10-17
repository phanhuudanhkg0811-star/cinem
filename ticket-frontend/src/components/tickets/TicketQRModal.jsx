import { motion } from 'motion/react';
import { X, QrCode, Popcorn, Film, CheckCircle2 } from 'lucide-react';

export default function TicketQRModal({ isOpen, ticket, onClose }) {
  if (!isOpen || !ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-sm bg-slate-900 border border-white/10 rounded-3xl p-6 shadow-2xl text-center space-y-4"
      >
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tiêu đề */}
        <div className="pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mã Vé Sẵn Sàng Check-in</span>
          </div>
          <h3 className="text-base font-bold text-white truncate px-6">
            {ticket.movie?.title}
          </h3>
          <p className="text-xs text-slate-400">
            {ticket.showtime?.cinemaName} • {ticket.showtime?.roomName}
          </p>
        </div>

        {/* Hộp mã QR trung tâm - Siêu tương phản để máy quét tại rạp đọc tức thì */}
        <div className="p-4 bg-white rounded-3xl shadow-2xl inline-block mx-auto border-4 border-slate-800">
          <div className="w-48 h-48 bg-slate-950 rounded-2xl flex flex-col items-center justify-center text-white relative overflow-hidden group">
            <QrCode className="w-36 h-36 text-rose-500 transition-transform group-hover:scale-105" />
            <div className="text-[10px] font-mono font-bold text-slate-300 mt-1">
              QUÉT TẠI CỬA SOÁT VÉ
            </div>
          </div>
        </div>

        {/* Thông tin vé tóm tắt */}
        <div className="bg-slate-950/80 rounded-2xl p-3 border border-white/5 text-xs font-mono space-y-1.5 text-left">
          <div className="flex justify-between">
            <span className="text-slate-400">Mã đặt chỗ:</span>
            <span className="text-rose-400 font-bold tracking-wider">{ticket.bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Giờ chiếu:</span>
            <span className="text-white font-bold">{ticket.showtime?.time} ({ticket.showtime?.date})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Ghế đã chọn:</span>
            <span className="text-emerald-400 font-bold">
              {ticket.seats?.map((s) => s.label).join(', ')}
            </span>
          </div>
          {ticket.combos && ticket.combos.length > 0 && (
            <div className="flex justify-between items-center pt-1 border-t border-white/5 text-amber-300">
              <span className="flex items-center gap-1 text-[11px]">
                <Popcorn className="w-3 h-3" />
                <span>Bắp nước:</span>
              </span>
              <span className="truncate max-w-[170px] text-right text-[11px]">
                {ticket.combos.map((c) => `${c.name} (x${c.quantity})`).join(', ')}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Đưa mã QR này vào máy quét tại rạp hoặc xuất trình cho nhân viên soát vé để vào phòng chiếu.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl font-bold text-xs bg-slate-800 text-white hover:bg-slate-700 transition-colors cursor-pointer"
        >
          Đóng Mã QR
        </button>
      </motion.div>
    </div>
  );
}
