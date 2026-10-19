import { useState, useEffect } from 'react';
import { QrCode, Film, Ticket, Popcorn, Check, Sparkles } from 'lucide-react';
import ScreenCurved from '../../components/cinema/ScreenCurved';
import SeatMatrix from '../../components/cinema/SeatMatrix';

export default function CustomerDisplayPage() {
  const [displayData, setDisplayData] = useState(() => {
    try {
      const saved = localStorage.getItem('cinem_customer_display_data');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      movieTitle: 'Dune: Hành Tinh Cát - Phần Hai',
      posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
      roomName: 'Phòng IMAX Laser 01',
      showtime: '19:30',
      format: 'IMAX 2D',
      selectedSeats: [],
      fnbItems: [],
      seatTotal: 0,
      fnbTotal: 0,
      grandTotal: 0,
    };
  });

  // Lắng nghe dữ liệu thời gian thực từ Quầy POS qua BroadcastChannel và Storage Event
  useEffect(() => {
    const channel = new BroadcastChannel('cinem_pos_sync');
    channel.onmessage = (event) => {
      if (event.data) {
        setDisplayData(event.data);
      }
    };

    const handleStorage = (e) => {
      if (e.key === 'cinem_customer_display_data' && e.newValue) {
        try {
          setDisplayData(JSON.parse(e.newValue));
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      channel.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const hasItems = (displayData.selectedSeats?.length || 0) > 0 || (displayData.fnbItems?.length || 0) > 0;

  return (
    <div className="fixed inset-0 bg-[#090b10] text-white flex flex-col justify-between overflow-hidden select-none font-sans">
      {/* Top Header Khách Hàng */}
      <header className="px-8 py-4 bg-black/80 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline tracking-tight font-black text-2xl">
            <span className="text-[#034ea2]">CIN</span>
            <span className="text-[#f26b38]">EM</span>
          </div>
          <div className="h-5 w-px bg-white/20" />
          <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-widest">
            MÀN HÌNH KHÁCH HÀNG • CUSTOMER DISPLAY
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>ĐỒNG BỘ THỜI GIAN THỰC VỚI THU NGÂN</span>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 p-6 grid grid-cols-12 gap-6 overflow-hidden">
        {/* Cột Trái: Phim & Sơ Đồ Ghế Đang Chọn (8 Cột) */}
        <div className="col-span-8 bg-[#11141e] rounded-2xl p-6 border border-white/10 flex flex-col justify-between overflow-hidden shadow-2xl">
          <div className="flex items-start justify-between pb-4 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded bg-[#f26b38] text-white text-[10px] font-black uppercase tracking-wider">
                  PHIM BẠN ĐANG CHỌN
                </span>
                <span className="px-2 py-0.5 rounded bg-white/10 text-gray-300 text-[10px] font-mono font-bold">
                  {displayData.format}
                </span>
              </div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                {displayData.movieTitle}
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {displayData.roomName} • Suất Chiếu: <strong className="text-orange-400">{displayData.showtime}</strong>
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono text-gray-400 uppercase block">VỊ TRÍ GHẾ ĐÃ CHỌN</span>
              <span className="text-xl font-black text-[#f26b38] font-mono">
                {displayData.selectedSeats?.length > 0
                  ? displayData.selectedSeats.map((s) => s.label).join(', ')
                  : 'Đang đợi chọn ghế...'}
              </span>
            </div>
          </div>

          {/* Sơ đồ ghế to trực quan */}
          <div className="flex-1 flex flex-col justify-center items-center py-4 bg-[#090b10] rounded-xl border border-white/5 my-2 overflow-x-auto">
            <div className="scale-90 sm:scale-100 origin-center">
              <ScreenCurved />
              {displayData.seatMap && (
                <div className="mt-3">
                  <SeatMatrix
                    seatMap={displayData.seatMap}
                    selectedSeats={displayData.selectedSeats || []}
                    isDisabled={true}
                    onSelectSeat={() => {}}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-white/10">
            <span>* Quý khách vui lòng xác nhận vị trí ghế ngồi trước khi quét mã thanh toán.</span>
            <span className="text-[11px] font-mono text-gray-500">CINEM DUAL-DISPLAY ENGINE</span>
          </div>
        </div>

        {/* Cột Phải: Hóa Đơn & Mã QR Thanh Toán Trực Tiếp (4 Cột) */}
        <div className="col-span-4 bg-[#11141e] rounded-2xl p-6 border border-white/10 flex flex-col justify-between shadow-2xl">
          <div className="space-y-4">
            <span className="text-xs font-black uppercase text-gray-300 tracking-wider block pb-2 border-b border-white/10">
              CHI TIẾT HÓA ĐƠN TẠI QUẦY
            </span>

            {/* Chi tiết vé */}
            {displayData.selectedSeats?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>Vé Xem Phim ({displayData.selectedSeats.length} Ghế)</span>
                  <span className="text-[#f26b38] font-mono">
                    {displayData.seatTotal?.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  Vị trí: <strong>{displayData.selectedSeats.map((s) => s.label).join(', ')}</strong>
                </p>
              </div>
            )}

            {/* Chi tiết F&B */}
            {displayData.fnbItems?.length > 0 && (
              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span>Bắp Nước & Combo</span>
                  <span className="text-[#f26b38] font-mono">
                    {displayData.fnbTotal?.toLocaleString('vi-VN')} đ
                  </span>
                </div>
                {displayData.fnbItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-[11px] text-gray-400">
                    <span className="truncate max-w-[180px]">{item.name} x{item.qty}</span>
                    <span className="font-mono">{(item.price * item.qty).toLocaleString('vi-VN')}</span>
                  </div>
                ))}
              </div>
            )}

            {!hasItems && (
              <div className="text-center py-12 text-gray-500 space-y-1">
                <Film className="w-8 h-8 mx-auto text-gray-600" />
                <p className="text-xs">Đang chờ thu ngân lên đơn hàng...</p>
              </div>
            )}

            {/* Tổng cộng */}
            <div className="pt-3 border-t border-white/10 flex items-baseline justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase">TỔNG THANH TOÁN:</span>
              <span className="text-2xl font-black text-[#f26b38] font-mono">
                {(displayData.grandTotal || 0).toLocaleString('vi-VN')} VNĐ
              </span>
            </div>
          </div>

          {/* Khung Mã QR Thanh Toán VietQR Tự Động */}
          <div className="p-4 rounded-xl bg-white text-gray-900 text-center space-y-2 shadow-lg">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 block">
              QUÉT MÃ VIETQR ĐỂ THANH TOÁN
            </span>
            <div className="w-32 h-32 mx-auto bg-gray-50 rounded-xl p-2 flex items-center justify-center border border-gray-300 shadow-inner">
              <QrCode className="w-28 h-28 text-gray-900" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold text-[#034ea2] block">
                CINEM BOX OFFICE #02
              </span>
              <span className="text-[10px] text-gray-500 font-medium">
                Mở ứng dụng Ngân Hàng hoặc MoMo để quét
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Ticker */}
      <footer className="px-8 py-2.5 bg-black border-t border-white/10 text-xs text-gray-400 flex items-center justify-between shrink-0">
        <p>Cảm ơn quý khách đã lựa chọn cụm rạp chiếu phim CINEM • Chúc quý khách xem phim vui vẻ!</p>
        <span className="font-mono text-[10px] text-gray-600">CINEM DUAL-DISPLAY SYSTEM</span>
      </footer>
    </div>
  );
}
