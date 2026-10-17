import { motion } from 'motion/react';
import { X, QrCode, Popcorn } from 'lucide-react';

export default function TicketQRModal({ isOpen = true, ticket, onClose }) {
  if (!isOpen || !ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-sm bg-white border border-gray-200 rounded-2xl p-6 shadow-2xl text-center space-y-4"
      >
        {/* Nút đóng */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tiêu đề */}
        <div className="pt-1">
          <h3 className="text-base font-black text-gray-900 truncate px-4 uppercase">
            {ticket.movie?.title}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {ticket.showtime?.cinemaName} • {ticket.showtime?.roomName}
          </p>
        </div>

        {/* QR Code Container */}
        <div className="p-3 bg-white rounded-xl inline-block mx-auto border-2 border-dashed border-gray-300">
          <div className="w-44 h-44 bg-white rounded-lg flex flex-col items-center justify-center text-gray-900">
            <QrCode className="w-32 h-32 text-[#f26b38] mb-1" />
            <span className="text-[10px] font-mono font-black text-gray-600 tracking-wider">
              QUÉT TẠI CỬA SOÁT VÉ
            </span>
          </div>
        </div>

        {/* Thông tin vé */}
        <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 text-xs space-y-1.5 text-left font-mono">
          <div className="flex justify-between">
            <span className="text-gray-500">Mã Đặt Vé:</span>
            <span className="text-[#f26b38] font-black">{ticket.bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Suất Chiếu:</span>
            <span className="text-gray-800 font-semibold">{ticket.showtime?.time} ({ticket.showtime?.date})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Vị Trí Ghế:</span>
            <span className="text-[#034ea2] font-black">
              {ticket.seats?.map((s) => s.label).join(', ')}
            </span>
          </div>
          {ticket.combos && ticket.combos.length > 0 && (
            <div className="flex justify-between items-center pt-1.5 border-t border-gray-200 text-orange-700 text-[11px]">
              <span className="flex items-center gap-1 font-semibold">
                <Popcorn className="w-3 h-3 text-[#f26b38]" />
                <span>Bắp nước:</span>
              </span>
              <span className="truncate max-w-[170px] text-right font-medium">
                {ticket.combos.map((c) => `${c.name} (x${c.quantity})`).join(', ')}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-gray-500">
          Xuất trình mã QR này tại cổng soát vé rạp Galaxy Cinema để vào phòng xem phim.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-lg text-xs font-bold bg-[#f26b38] hover:bg-[#d9531e] text-white transition-colors cursor-pointer shadow-xs uppercase tracking-wide"
        >
          Đóng
        </button>
      </motion.div>
    </div>
  );
}
