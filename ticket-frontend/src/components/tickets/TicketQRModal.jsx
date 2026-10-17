import { motion } from 'motion/react';
import { X, QrCode, Popcorn } from 'lucide-react';

export default function TicketQRModal({ isOpen, ticket, onClose }) {
  if (!isOpen || !ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-sm bg-[#13151b] border border-white/10 rounded-2xl p-6 shadow-2xl text-center space-y-4"
      >
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tiêu đề */}
        <div className="pt-1">
          <h3 className="text-base font-bold text-white truncate px-4">
            {ticket.movie?.title}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            {ticket.showtime?.cinemaName} • {ticket.showtime?.roomName}
          </p>
        </div>

        {/* QR Code Container */}
        <div className="p-3 bg-white rounded-xl inline-block mx-auto border border-zinc-200">
          <div className="w-44 h-44 bg-black rounded-lg flex flex-col items-center justify-center text-white">
            <QrCode className="w-32 h-32 text-red-600 mb-1" />
            <span className="text-[9px] font-mono font-bold text-zinc-300 tracking-wider">
              QUÉT TẠI CỬA SOÁT VÉ
            </span>
          </div>
        </div>

        {/* Thông tin vé */}
        <div className="bg-[#191c25] rounded-xl p-3 border border-white/[0.06] text-xs space-y-1.5 text-left font-mono">
          <div className="flex justify-between">
            <span className="text-zinc-400">Mã đặt vé:</span>
            <span className="text-white font-bold">{ticket.bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Suất chiếu:</span>
            <span className="text-zinc-200 font-semibold">{ticket.showtime?.time} ({ticket.showtime?.date})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Ghế:</span>
            <span className="text-emerald-400 font-bold">
              {ticket.seats?.map((s) => s.label).join(', ')}
            </span>
          </div>
          {ticket.combos && ticket.combos.length > 0 && (
            <div className="flex justify-between items-center pt-1 border-t border-white/[0.06] text-amber-300 text-[11px]">
              <span className="flex items-center gap-1">
                <Popcorn className="w-3 h-3" />
                <span>Bắp nước:</span>
              </span>
              <span className="truncate max-w-[170px] text-right">
                {ticket.combos.map((c) => `${c.name} (x${c.quantity})`).join(', ')}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-zinc-400">
          Đưa mã QR này vào máy quét tại rạp chiếu để vào phòng xem phim.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-lg font-bold text-xs bg-[#222634] text-white hover:bg-[#2c3144] transition-colors cursor-pointer"
        >
          Đóng
        </button>
      </motion.div>
    </div>
  );
}
