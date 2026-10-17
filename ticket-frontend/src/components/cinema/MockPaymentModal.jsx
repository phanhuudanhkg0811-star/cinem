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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-md bg-white border border-gray-200 rounded-2xl p-6 shadow-2xl text-center space-y-4 max-h-[92vh] overflow-y-auto"
      >
        {/* Close Button Top Right */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Icon */}
        <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-xl font-black text-gray-900 uppercase">
            Thanh Toán Thành Công!
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Vé điện tử Galaxy Cinema đã được lưu và gửi tới bạn
          </p>
        </div>

        {/* E-Ticket Breakdown Card */}
        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-left text-xs space-y-2">
          <div className="flex justify-between border-b border-gray-200 pb-2">
            <span className="text-gray-500 font-semibold">Mã Đặt Vé:</span>
            <span className="font-mono font-black text-[#f26b38] tracking-wider text-sm">{bookingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Phim:</span>
            <span className="font-bold text-gray-900 text-right truncate max-w-[200px]">{movie.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Suất chiếu:</span>
            <span className="text-gray-800 font-medium">{showtime.time} • {showtime.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Rạp & Phòng:</span>
            <span className="text-gray-800 font-medium">{showtime.cinemaName} ({showtime.roomName})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Vị trí ghế:</span>
            <span className="font-black text-[#034ea2]">
              {selectedSeats.map((s) => s.label).join(', ')}
            </span>
          </div>

          {/* F&B Items if selected */}
          {selectedCombos.length > 0 && (
            <div className="pt-2 border-t border-gray-200 space-y-1">
              <div className="flex items-center gap-1.5 text-orange-600 font-bold">
                <Popcorn className="w-3.5 h-3.5" />
                <span>Bắp nước:</span>
              </div>
              {selectedCombos.map((combo) => (
                <div key={combo.id} className="flex justify-between pl-5 text-[11px] text-gray-600">
                  <span>
                    {combo.name} <strong className="text-gray-900">x{combo.quantity}</strong>
                  </span>
                  <span className="text-[#f26b38] font-mono font-bold">
                    {(combo.price * combo.quantity).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-gray-200 font-bold">
            <span className="text-gray-700">Tổng thanh toán:</span>
            <span className="text-[#f26b38] text-base font-black font-mono">{totalPrice.toLocaleString('vi-VN')} đ</span>
          </div>
        </div>

        {/* QR Check-in Code Box */}
        <div className="p-3 bg-white rounded-xl inline-block mx-auto border-2 border-dashed border-gray-300">
          <div className="w-28 h-28 bg-white rounded-lg flex flex-col items-center justify-center text-gray-900">
            <QrCode className="w-16 h-16 text-[#f26b38] mb-0.5" />
            <span className="text-[9px] font-mono text-gray-500 font-bold tracking-wider">MÃ QR CHECK-IN</span>
          </div>
        </div>

        <p className="text-[11px] text-gray-500">
          Xuất trình mã QR này tại cổng soát vé rạp Galaxy Cinema để vào phòng chiếu.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              if (onFinish) onFinish();
              navigate('/my-tickets');
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg font-bold text-xs bg-orange-50 text-[#f26b38] border border-orange-200 hover:bg-[#f26b38] hover:text-white transition-colors cursor-pointer"
          >
            <Ticket className="w-4 h-4" />
            <span>Ví Vé Của Tôi</span>
          </button>

          <button
            type="button"
            onClick={onFinish}
            className="flex-1 py-2.5 rounded-lg font-bold text-xs bg-[#f26b38] text-white hover:bg-[#d9531e] active:scale-95 transition-all cursor-pointer shadow-md shadow-orange-500/20 uppercase tracking-wide"
          >
            Về Trang Chủ
          </button>
        </div>
      </motion.div>
    </div>
  );
}
