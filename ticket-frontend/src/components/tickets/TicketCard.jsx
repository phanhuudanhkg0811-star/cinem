import { QrCode, Clock, MapPin, Popcorn, Armchair } from 'lucide-react';

export default function TicketCard({ ticket, onOpenQR }) {
  const isUpcoming = ticket.isUpcoming !== false;

  return (
    <div
      className={`relative w-full rounded-xl border overflow-hidden transition-colors ${
        isUpcoming
          ? 'bg-[#14161f] border-white/10 hover:border-zinc-500'
          : 'bg-[#101217] border-white/[0.04] opacity-65'
      }`}
    >
      <div className="flex flex-col lg:flex-row items-stretch">
        {/* Phần Thân Vé */}
        <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Poster Phim */}
          <div className="w-20 h-28 sm:w-24 sm:h-36 rounded-lg overflow-hidden flex-shrink-0 bg-black relative shadow-sm">
            <img
              src={ticket.movie?.posterUrl}
              alt={ticket.movie?.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-black/80 text-white">
              {ticket.showtime?.format || '2D'}
            </span>
          </div>

          {/* Chi tiết suất chiếu & Ghế */}
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  isUpcoming
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/40'
                    : 'bg-zinc-800 text-zinc-400'
                }`}
              >
                {isUpcoming ? 'Vé Sắp Chiếu' : 'Đã Xem'}
              </span>
              <span className="text-xs font-mono text-zinc-400">
                Mã: <strong className="text-white">{ticket.bookingCode}</strong>
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              {ticket.movie?.title}
            </h3>

            {/* Thông tin Rạp & Giờ chiếu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-300">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <span className="truncate">{ticket.showtime?.cinemaName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                <span>
                  <strong>{ticket.showtime?.time}</strong> ({ticket.showtime?.date})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Armchair className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                <span>
                  Phòng: <strong>{ticket.showtime?.roomName}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
                <span>Ghế: {ticket.seats?.map((s) => s.label).join(', ')}</span>
              </div>
            </div>

            {/* Combo Bắp Nước */}
            {ticket.combos && ticket.combos.length > 0 && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-[#191c26] text-xs text-amber-200">
                <Popcorn className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span className="truncate font-medium">
                  {ticket.combos.map((c) => `${c.name} x${c.quantity}`).join(' + ')}
                </span>
              </div>
            )}

            {/* Tổng tiền */}
            <div className="text-xs text-zinc-400">
              Tổng tiền: <strong className="text-sm font-bold text-white font-mono">{ticket.grandTotal?.toLocaleString('vi-VN')} đ</strong>
            </div>
          </div>
        </div>

        {/* Vết khuyết chia cuống vé */}
        <div className="relative hidden lg:flex flex-col items-center justify-between w-4 py-2">
          <div className="w-4 h-4 rounded-full bg-[#0b0c0e] -mt-4 border-b border-white/10" />
          <div className="w-0.5 flex-1 border-r border-dashed border-white/20" />
          <div className="w-4 h-4 rounded-full bg-[#0b0c0e] -mb-4 border-t border-white/10" />
        </div>

        {/* Cuống Vé */}
        <div className="lg:w-44 bg-[#101218] p-4 flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-3 border-t lg:border-t-0 lg:border-l border-white/[0.06] text-center">
          <div className="flex items-center lg:flex-col gap-3">
            <div
              onClick={() => onOpenQR(ticket)}
              className="w-16 h-16 bg-white rounded-lg p-1 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
              title="Nhấn để phóng to mã QR"
            >
              <QrCode className="w-full h-full text-black" />
            </div>

            <div className="text-left lg:text-center">
              <span className="block text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">
                Mã Check-in
              </span>
              <span className="font-mono font-bold text-xs text-white">
                {ticket.bookingCode}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenQR(ticket)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-600 text-white hover:bg-red-500 transition-colors cursor-pointer"
          >
            Mở Mã QR
          </button>
        </div>
      </div>
    </div>
  );
}
