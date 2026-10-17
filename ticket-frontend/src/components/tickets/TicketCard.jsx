import { QrCode, Clock, MapPin, Popcorn, Calendar, Armchair } from 'lucide-react';
import { motion } from 'motion/react';

export default function TicketCard({ ticket, onOpenQR }) {
  const isUpcoming = ticket.isUpcoming !== false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`relative w-full rounded-3xl border overflow-hidden shadow-xl transition-all ${
        isUpcoming
          ? 'bg-slate-900/90 border-white/10 hover:border-rose-500/40 shadow-rose-950/20'
          : 'bg-slate-900/50 border-white/5 opacity-75 grayscale-[0.3]'
      }`}
    >
      <div className="flex flex-col lg:flex-row items-stretch">
        {/* Phần Thân Vé (Ticket Main Body) */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          {/* Poster Phim */}
          <div className="w-24 h-36 sm:w-28 sm:h-40 rounded-2xl overflow-hidden flex-shrink-0 bg-slate-950 border border-white/10 relative shadow-md">
            <img
              src={ticket.movie?.posterUrl}
              alt={ticket.movie?.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-600/90 text-white shadow">
              {ticket.showtime?.format || '2D'}
            </span>
          </div>

          {/* Chi tiết suất chiếu & Ghế */}
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isUpcoming
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-700/50 text-slate-300'
                }`}
              >
                {isUpcoming ? '● Vé Sắp Chiếu' : '✓ Đã Sử Dụng'}
              </span>
              <span className="text-xs font-mono text-slate-400">
                Mã vé: <strong className="text-rose-400">{ticket.bookingCode}</strong>
              </span>
            </div>

            <h3 className="text-lg font-bold text-white tracking-wide">
              {ticket.movie?.title}
            </h3>

            {/* Thông tin Rạp & Giờ chiếu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                <span className="truncate">{ticket.showtime?.cinemaName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>
                  <strong>{ticket.showtime?.time}</strong> ({ticket.showtime?.date})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Armchair className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>
                  Phòng: <strong>{ticket.showtime?.roomName}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                <span>Ghế: {ticket.seats?.map((s) => s.label).join(', ')}</span>
              </div>
            </div>

            {/* Combo Bắp Nước đính kèm nếu có */}
            {ticket.combos && ticket.combos.length > 0 && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
                <Popcorn className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span className="truncate font-medium">
                  Combo: {ticket.combos.map((c) => `${c.name} x${c.quantity}`).join(' + ')}
                </span>
              </div>
            )}

            {/* Tổng tiền */}
            <div className="text-xs text-slate-400 pt-1">
              Tổng thanh toán: <strong className="text-sm font-black text-white font-mono">{ticket.grandTotal?.toLocaleString('vi-VN')} đ</strong>
            </div>
          </div>
        </div>

        {/* Vạch Cắt Cuống Vé & Khuyết Bán Nguyệt (Ticket Stub Perforation) */}
        <div className="relative hidden lg:flex flex-col items-center justify-between w-6 py-3">
          {/* Vết khuyết tròn trên đỉnh */}
          <div className="w-6 h-6 rounded-full bg-slate-950 -mt-6 border-b border-white/10" />
          {/* Đường đục lỗ đứt khúc */}
          <div className="w-0.5 flex-1 border-r-2 border-dashed border-white/20" />
          {/* Vết khuyết tròn dưới đáy */}
          <div className="w-6 h-6 rounded-full bg-slate-950 -mb-6 border-t border-white/10" />
        </div>

        {/* Phần Cuống Vé (Ticket Stub & QR Action) */}
        <div className="lg:w-48 bg-slate-950/70 p-5 sm:p-6 flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-3 border-t lg:border-t-0 lg:border-l border-white/10 text-center">
          <div className="flex items-center lg:flex-col gap-3 lg:gap-2">
            <div
              onClick={() => onOpenQR(ticket)}
              className="w-16 h-16 sm:w-20 sm:h-20 bg-white rounded-xl p-1.5 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all shadow-md group"
              title="Bấm để phóng to mã QR"
            >
              <QrCode className="w-full h-full text-slate-900 group-hover:text-rose-600 transition-colors" />
            </div>

            <div className="text-left lg:text-center">
              <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Mã Check-in
              </span>
              <span className="font-mono font-bold text-xs sm:text-sm text-rose-400 tracking-wider">
                {ticket.bookingCode}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenQR(ticket)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30 cursor-pointer"
          >
            Mở Mã QR
          </button>
        </div>
      </div>
    </motion.div>
  );
}
