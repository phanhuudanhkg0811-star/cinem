import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QrCode, Clock, MapPin, Popcorn, Armchair, Scissors, CheckCheck, Share2 } from 'lucide-react';

export default function TicketCard({ ticket, onOpenQR }) {
  // Trạng thái vé đã xé hay chưa (lưu theo mã bookingCode trong LocalStorage)
  const storageKey = `cinem_ticket_torn_${ticket.bookingCode}`;
  const [isTorn, setIsTorn] = useState(() => {
    return localStorage.getItem(storageKey) === 'true';
  });

  const isUpcoming = ticket.isUpcoming !== false;

  const handleTearTicket = () => {
    setIsTorn(true);
    try {
      localStorage.setItem(storageKey, 'true');
    } catch (e) {
      console.warn('Lỗi lưu trạng thái xé vé', e);
    }
  };

  return (
    <div className="relative w-full select-none">
      <div className="flex flex-col lg:flex-row items-stretch filter drop-shadow-sm transition-all duration-300 hover:drop-shadow-md">
        {/* ================= PHẦN THÂN VÉ (TICKET MAIN BODY) ================= */}
        <div
          className={`flex-1 min-w-0 p-5 sm:p-6 rounded-2xl lg:rounded-r-none border border-gray-200/90 transition-all ${
            isTorn ? 'bg-amber-50/20' : 'bg-white'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
            {/* Poster Phim */}
            <div className="w-20 h-28 sm:w-28 sm:h-40 rounded-xl overflow-hidden shrink-0 bg-gray-100 relative shadow-sm border border-gray-200">
              <img
                src={ticket.movie?.posterUrl}
                alt={ticket.movie?.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[9px] font-black bg-black/75 text-white">
                {ticket.showtime?.format || '2D'}
              </span>
            </div>

            {/* Thông tin Suất Chiếu & Rạp */}
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                      isTorn
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : isUpcoming
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {isTorn ? 'Đã Soát Vé' : isUpcoming ? 'Vé Sắp Chiếu' : 'Lịch Sử'}
                  </span>

                  <span className="text-[11px] font-mono font-bold text-gray-500 truncate">
                    Mã Vé: <strong className="text-gray-900">{ticket.bookingCode}</strong>
                  </span>
                </div>

                <span className="text-[10px] font-mono font-bold text-gray-400 shrink-0">
                  SERIAL: #CINEM-{ticket.bookingCode?.slice(-4) || '9201'}
                </span>
              </div>

              {/* Tên phim */}
              <h3 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight uppercase leading-snug truncate">
                {ticket.movie?.title}
              </h3>

              {/* Thông tin Rạp, Suất, Phòng, Ghế */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-600 pt-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#f26b38] shrink-0" />
                  <span className="font-bold text-gray-800 truncate">{ticket.showtime?.cinemaName}</span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <Clock className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span className="truncate">
                    Suất: <strong className="text-[#034ea2]">{ticket.showtime?.time}</strong> ({ticket.showtime?.date})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <Armchair className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span className="truncate">
                    Phòng chiếu: <strong>{ticket.showtime?.roomName}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5 font-black text-[#f26b38] min-w-0">
                  <span className="truncate">Vị trí ghế: {ticket.seats?.map((s) => s.label).join(', ')}</span>
                </div>
              </div>

              {/* Combo Bắp Nước (Có min-w-0 và truncate an toàn, không làm phình card) */}
              {ticket.combos && ticket.combos.length > 0 && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 border border-orange-200/80 text-xs text-orange-950 font-medium min-w-0">
                  <Popcorn className="w-3.5 h-3.5 text-[#f26b38] shrink-0" />
                  <span className="truncate flex-1 min-w-0" title={ticket.combos.map((c) => `${c.name} (x${c.quantity})`).join(' + ')}>
                    {ticket.combos.map((c) => `${c.name} (x${c.quantity})`).join(' + ')}
                  </span>
                </div>
              )}

              {/* Tổng tiền & Giả lập Barcode Rạp In Nhiệt */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-100">
                <div className="text-xs text-gray-500">
                  Tổng thanh toán:{' '}
                  <strong className="text-sm sm:text-base font-black text-[#f26b38] font-mono">
                    {ticket.grandTotal?.toLocaleString('vi-VN')} đ
                  </strong>
                </div>

                {/* Barcode SVG Cinema Metaphor */}
                <div className="flex items-center gap-1 opacity-70 shrink-0">
                  <div className="h-5 w-1 bg-gray-800" />
                  <div className="h-5 w-0.5 bg-gray-800" />
                  <div className="h-5 w-1.5 bg-gray-800" />
                  <div className="h-5 w-0.5 bg-gray-800" />
                  <div className="h-5 w-2 bg-gray-800" />
                  <div className="h-5 w-1 bg-gray-800" />
                  <div className="h-5 w-0.5 bg-gray-800" />
                  <div className="h-5 w-1.5 bg-gray-800" />
                  <div className="h-5 w-0.5 bg-gray-800" />
                  <div className="h-5 w-1 bg-gray-800" />
                  <div className="h-5 w-2 bg-gray-800" />
                  <span className="text-[9px] font-mono tracking-widest text-gray-500 ml-1">CINEM-PASS</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= ĐƯỜNG RĂNG CƯA ĐỤC LỖ XÉ VÉ (PERFORATIONS) ================= */}
        {/* Lỗ khuyết dạng bán nguyệt khoét lõm vào trong thân vé, KHÔNG lồi ra ngoài gây đè nhau */}
        <div className="relative hidden lg:flex flex-col items-center justify-between w-6 bg-white border-y border-gray-200/90 py-0 z-10 shrink-0">
          {/* Lỗ khuyết trên: uốn cong lõm xuống (nằm gọn gàng bên trong viền vé) */}
          <div className="w-5 h-2.5 rounded-b-full bg-[#fdfdfd] border-b border-x border-gray-300 shadow-inner shrink-0" />

          {/* Dải răng cưa đục lỗ (Perforation Holes) */}
          <div className="flex flex-col items-center justify-evenly h-full w-full py-2">
            {[...Array(9)].map((_, i) => (
              <div
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-gray-300/80 my-1"
              />
            ))}
          </div>

          {/* Lỗ khuyết dưới: uốn cong lõm lên (nằm gọn gàng bên trong viền vé) */}
          <div className="w-5 h-2.5 rounded-t-full bg-[#fdfdfd] border-t border-x border-gray-300 shadow-inner shrink-0" />
        </div>

        {/* ================= PHẦN CUỐNG VÉ KIỂM SOÁT (TICKET STUB) ================= */}
        <motion.div
          animate={
            isTorn
              ? { x: 8, rotate: 1.2, opacity: 0.95 }
              : { x: 0, rotate: 0, opacity: 1 }
          }
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          className={`w-full lg:w-60 shrink-0 p-5 flex flex-col items-center justify-between gap-3 border-t lg:border-t lg:border-r lg:border-b border-gray-200/90 rounded-2xl lg:rounded-l-none text-center relative overflow-hidden ${
            isTorn ? 'bg-amber-50/50' : 'bg-gray-50/90'
          }`}
        >
          {/* Con dấu mực đỏ đã soát vé (Stamp khi xé vé) */}
          <AnimatePresence>
            {isTorn && (
              <motion.div
                initial={{ scale: 2, opacity: 0, rotate: -25 }}
                animate={{ scale: 1, opacity: 1, rotate: -12 }}
                exit={{ scale: 0, opacity: 0 }}
                className="absolute inset-0 m-auto w-36 h-14 border-4 border-dashed border-red-600 rounded-lg flex flex-col items-center justify-center text-red-600 font-black pointer-events-none z-20 bg-white/70 backdrop-blur-2xs shadow-md"
              >
                <span className="text-xs tracking-wider uppercase">CINEM CHECK-IN</span>
                <span className="text-[10px] tracking-widest font-mono">ĐÃ SOÁT VÉ</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tiêu đề cuống vé */}
          <div className="w-full text-center">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">
              CUỐNG VÉ KIỂM SOÁT
            </span>
            <span className="text-xs font-mono font-black text-gray-800">
              {ticket.bookingCode}
            </span>
          </div>

          {/* Mã QR Code Check-in */}
          <div
            onClick={() => onOpenQR(ticket)}
            className="w-20 h-20 bg-white p-1.5 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer hover:border-[#f26b38] transition-all hover:scale-105 shadow-xs"
            title="Nhấp để phóng to mã QR check-in"
          >
            <QrCode className="w-16 h-16 text-gray-800" />
          </div>

          {/* Nút Xé Vé / Soát vé tương tác */}
          <div className="w-full space-y-1.5">
            {!isTorn ? (
              <button
                type="button"
                onClick={handleTearTicket}
                className="w-full py-2 px-3 rounded-lg text-xs font-black bg-gradient-to-r from-[#f26b38] to-[#d9531e] text-white hover:brightness-110 active:scale-95 transition-all shadow-md shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wider"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>XÉ VÉ VÀO RẠP</span>
              </button>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1 py-1.5 text-xs font-bold text-red-600 bg-red-50 rounded-lg border border-red-200">
                  <CheckCheck className="w-4 h-4 text-red-600" />
                  <span>Đã Soát Vé (Used)</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsTorn(false);
                    localStorage.removeItem(storageKey);
                  }}
                  className="text-[10px] text-gray-400 hover:text-gray-600 underline cursor-pointer"
                >
                  Khôi phục vé (Demo)
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenQR(ticket)}
              className="text-[11px] font-bold text-[#034ea2] hover:text-[#f26b38] transition-colors block mx-auto underline cursor-pointer"
            >
              Xem QR Phóng To
            </button>

            <span className="text-[9px] text-gray-400 block text-center leading-tight pt-1">
              * Nhân viên soát vé bấm xác nhận tại cửa rạp trước giờ chiếu
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
