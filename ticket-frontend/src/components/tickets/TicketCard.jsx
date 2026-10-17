import { QrCode, Clock, MapPin, Popcorn, Armchair } from 'lucide-react';

export default function TicketCard({ ticket, onOpenQR }) {
  const isUpcoming = ticket.isUpcoming !== false;

  return (
    <div
      className={`relative w-full rounded-2xl border overflow-hidden transition-all duration-200 ${
        isUpcoming
          ? 'bg-white border-gray-200 shadow-sm hover:shadow-md'
          : 'bg-gray-50 border-gray-200 opacity-75'
      }`}
    >
      <div className="flex flex-col lg:flex-row items-stretch">
        {/* Phần Thân Vé */}
        <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Poster Phim */}
          <div className="w-20 h-28 sm:w-24 sm:h-36 rounded-lg overflow-hidden shrink-0 bg-gray-100 relative shadow-sm">
            <img
              src={ticket.movie?.posterUrl}
              alt={ticket.movie?.title}
              className="w-full h-full object-cover"
            />
            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/70 text-white">
              {ticket.showtime?.format || '2D'}
            </span>
          </div>

          {/* Chi tiết suất chiếu & Ghế */}
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                  isUpcoming
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {isUpcoming ? 'Vé Sắp Chiếu' : 'Đã Xem'}
              </span>
              <span className="text-xs font-mono text-gray-500">
                Mã Đặt Vé: <strong className="text-gray-900">{ticket.bookingCode}</strong>
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-gray-900 tracking-tight uppercase">
              {ticket.movie?.title}
            </h3>

            {/* Thông tin Rạp & Giờ chiếu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-gray-600">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#f26b38] shrink-0" />
                <span className="truncate font-semibold">{ticket.showtime?.cinemaName}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                <span>
                  <strong>{ticket.showtime?.time}</strong> ({ticket.showtime?.date})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Armchair className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                <span>
                  Phòng chiếu: <strong>{ticket.showtime?.roomName}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-[#034ea2]">
                <span>Ghế: {ticket.seats?.map((s) => s.label).join(', ')}</span>
              </div>
            </div>

            {/* Combo Bắp Nước */}
            {ticket.combos && ticket.combos.length > 0 && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 border border-orange-100 text-xs text-orange-900">
                <Popcorn className="w-3.5 h-3.5 text-[#f26b38] shrink-0" />
                <span className="truncate font-semibold">
                  {ticket.combos.map((c) => `${c.name} x${c.quantity}`).join(' + ')}
                </span>
              </div>
            )}

            {/* Tổng tiền */}
            <div className="text-xs text-gray-500">
              Tổng tiền thanh toán:{' '}
              <strong className="text-sm font-black text-[#f26b38] font-mono">
                {ticket.grandTotal?.toLocaleString('vi-VN')} đ
              </strong>
            </div>
          </div>
        </div>

        {/* Vết khuyết chia cuống vé */}
        <div className="relative hidden lg:flex flex-col items-center justify-between w-4 py-2">
          <div className="w-4 h-4 rounded-full bg-[#fdfdfd] -mt-4 border-b border-gray-200" />
          <div className="w-0.5 flex-1 border-r border-dashed border-gray-300" />
          <div className="w-4 h-4 rounded-full bg-[#fdfdfd] -mb-4 border-t border-gray-200" />
        </div>

        {/* Cuống Vé */}
        <div className="lg:w-44 bg-gray-50/70 p-4 flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-3 border-t lg:border-t-0 lg:border-l border-gray-200 text-center">
          <div className="flex items-center lg:flex-col gap-3">
            <div
              onClick={() => onOpenQR(ticket)}
              className="w-16 h-16 bg-white p-1 rounded-lg border border-gray-200 flex items-center justify-center cursor-pointer hover:border-[#f26b38] transition-colors shadow-xs"
              title="Click để phóng to mã QR"
            >
              <QrCode className="w-12 h-12 text-gray-800" />
            </div>
            <div className="text-left lg:text-center">
              <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">
                Mã Check-in
              </span>
              <span className="text-xs font-mono font-bold text-gray-800">
                {ticket.bookingCode}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenQR(ticket)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#f26b38] hover:bg-[#d9531e] text-white transition-colors cursor-pointer shadow-xs whitespace-nowrap"
          >
            Mở Mã QR
          </button>
        </div>
      </div>
    </div>
  );
}
