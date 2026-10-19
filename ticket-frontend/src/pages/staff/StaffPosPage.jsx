import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Film, Popcorn, Plus, Minus, Trash2, Printer, CreditCard, Banknote, QrCode, CheckCircle2, ShoppingBag, RefreshCw, X, ExternalLink, Monitor, Sparkles } from 'lucide-react';
import moviesData from '../../mock/movies.json';
import showtimesData from '../../mock/showtimes.json';
import bookingService from '../../services/bookingService';
import ScreenCurved from '../../components/cinema/ScreenCurved';
import SeatMatrix from '../../components/cinema/SeatMatrix';
import SeatLegend from '../../components/cinema/SeatLegend';

export default function StaffPosPage() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('seats'); // 'seats' | 'fnb'

  // Phim và suất chiếu đang chọn tại quầy
  const [selectedMovie, setSelectedMovie] = useState(moviesData[0]);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(1);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Danh mục F&B công nghiệp (loại bỏ emoji vụn vặt)
  const [fnbItems, setFnbItems] = useState([
    { id: 'c1', name: 'Combo Solo (1 Bắp Lớn + 1 Nước 32oz)', price: 79000, category: 'Combo', stock: 48, code: 'CB-SOLO' },
    { id: 'c2', name: 'Combo Couple (1 Bắp Lớn + 2 Nước 32oz)', price: 109000, category: 'Combo', stock: 65, code: 'CB-COUPLE' },
    { id: 'c3', name: 'Combo Family (2 Bắp Lớn + 4 Nước 32oz)', price: 189000, category: 'Combo', stock: 24, code: 'CB-FAMILY' },
    { id: 'c4', name: 'Combo Bom Tấn Limited Cup 2026', price: 149000, category: 'Combo', stock: 15, code: 'CB-LIMITED' },
    { id: 'p1', name: 'Bắp Rang Bơ Phô Mai Thượng Hạng', price: 55000, category: 'Bắp', stock: 90, code: 'POP-CHEESE' },
    { id: 'p2', name: 'Bắp Rang Bơ Caramel Ngọt Dịu', price: 55000, category: 'Bắp', stock: 78, code: 'POP-CARAMEL' },
    { id: 'p3', name: 'Bắp Rang Bơ Mặn Truyền Thống', price: 45000, category: 'Bắp', stock: 110, code: 'POP-SALT' },
    { id: 'd1', name: 'Coca-Cola Tươi 32oz Lạnh', price: 32000, category: 'Nước', stock: 150, code: 'DRK-COKE' },
    { id: 'd2', name: 'Sprite Chanh Tươi 32oz Lạnh', price: 32000, category: 'Nước', stock: 120, code: 'DRK-SPRITE' },
    { id: 'd3', name: 'Nước Khoáng Dasani 500ml', price: 20000, category: 'Nước', stock: 200, code: 'DRK-WATER' },
  ]);

  // Giỏ hàng tại quầy
  const [fnbCart, setFnbCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'qr' | 'card'
  const [receiptModal, setReceiptModal] = useState(null);

  // Load sơ đồ ghế khi đổi suất chiếu
  useEffect(() => {
    async function loadSeatMap() {
      const seats = await bookingService.getSeatMap(selectedShowtimeId);
      setSeatMap(seats);
      setSelectedSeats([]);
    }
    loadSeatMap();
  }, [selectedShowtimeId]);

  const currentShowtime = showtimesData.find((st) => st.id === selectedShowtimeId) || showtimesData[0];

  // Tính tiền vé
  const calculateSeatTotal = () => {
    if (!currentShowtime) return 0;
    return selectedSeats.reduce((sum, seat) => {
      if (seat.type === 'couple') return sum + (currentShowtime.priceCouple || 220000);
      if (seat.type === 'vip') return sum + (currentShowtime.priceVip || 120000);
      return sum + (currentShowtime.priceStandard || 95000);
    }, 0);
  };

  const seatTotal = calculateSeatTotal();
  const fnbTotal = fnbCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const grandTotal = seatTotal + fnbTotal;

  // ĐỒNG BỘ THỜI GIAN THỰC SANG MÀN HÌNH KHÁCH HÀNG (Qua BroadcastChannel & LocalStorage)
  useEffect(() => {
    const syncPayload = {
      movieTitle: selectedMovie.title,
      posterUrl: selectedMovie.posterUrl,
      roomName: currentShowtime.roomName || 'Phòng 01',
      showtime: currentShowtime.time || '19:30',
      format: currentShowtime.format || '2D',
      selectedSeats: selectedSeats.map((s) => ({ id: s.id, label: s.label, type: s.type })),
      seatMap,
      fnbItems: fnbCart.map((c) => ({ id: c.id, name: c.name, price: c.price, qty: c.qty })),
      seatTotal,
      fnbTotal,
      grandTotal,
    };

    try {
      localStorage.setItem('cinem_customer_display_data', JSON.stringify(syncPayload));
      const channel = new BroadcastChannel('cinem_pos_sync');
      channel.postMessage(syncPayload);
      channel.close();
    } catch (e) {
      console.warn('Lỗi đồng bộ màn hình phụ', e);
    }
  }, [selectedMovie, currentShowtime, selectedSeats, seatMap, fnbCart, seatTotal, fnbTotal, grandTotal]);

  // Click chọn ghế trên sơ đồ
  const handleSeatClick = useCallback((seat) => {
    if (seat.isBooked) return;
    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      }
      return [...prev, seat];
    });
  }, []);

  const addFnbToCart = (item) => {
    setFnbCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateFnbQty = (id, delta) => {
    setFnbCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  // Mở cửa sổ màn hình phụ thứ hai (cho setup 2 màn hình vật lý)
  const openSecondScreenWindow = () => {
    window.open(
      '/customer-display',
      'CINEM_Customer_Display',
      'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no'
    );
  };

  // Thanh toán và in hóa đơn tại quầy
  const handleCheckout = () => {
    if (selectedSeats.length === 0 && fnbCart.length === 0) return;

    // Trừ kho F&B
    setFnbItems((prev) =>
      prev.map((fnb) => {
        const inCart = fnbCart.find((c) => c.id === fnb.id);
        if (inCart) {
          return { ...fnb, stock: Math.max(0, fnb.stock - inCart.qty) };
        }
        return fnb;
      })
    );

    const bookingCode = `CNM-${Math.floor(100000 + Math.random() * 900000)}`;

    if (selectedSeats.length > 0) {
      try {
        const existing = JSON.parse(localStorage.getItem('cinem_saved_tickets') || '[]');
        const newTicket = {
          bookingCode,
          createdAt: new Date().toISOString(),
          paymentStatus: 'PAID',
          movie: {
            id: selectedMovie.id,
            title: selectedMovie.title,
            posterUrl: selectedMovie.posterUrl,
            duration: selectedMovie.duration,
          },
          showtime: {
            id: currentShowtime.id,
            cinemaName: currentShowtime.cinemaName || 'CINEM Nguyễn Huệ',
            roomName: currentShowtime.roomName || 'Phòng 01',
            date: currentShowtime.date || 'Hôm nay',
            time: currentShowtime.time || '19:30',
            format: currentShowtime.format || '2D',
          },
          seats: selectedSeats.map((s) => ({ id: s.id, label: s.label, type: s.type })),
          combos: fnbCart.map((c) => ({ id: c.id, name: c.name, price: c.price, quantity: c.qty })),
          seatTotal,
          fnbTotal,
          grandTotal,
          isUpcoming: true,
        };
        localStorage.setItem('cinem_saved_tickets', JSON.stringify([newTicket, ...existing]));
      } catch (e) {
        console.warn('Lỗi lưu vé tại quầy', e);
      }
    }

    setReceiptModal({
      receiptNo: bookingCode,
      time: new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN'),
      cashier: currentUser.name,
      movieTitle: selectedMovie.title,
      roomName: currentShowtime.roomName,
      showtime: currentShowtime.time,
      seats: selectedSeats.map((s) => s.label).join(', '),
      fnbItems: [...fnbCart],
      total: grandTotal,
      method: paymentMethod === 'cash' ? 'Tiền Mặt (Cash)' : paymentMethod === 'qr' ? 'Chuyển Khoản QR' : 'Thẻ Ngân Hàng POS',
    });

    setSelectedSeats([]);
    setFnbCart([]);
  };

  return (
    <div className="min-h-screen bg-[#edf0f5] text-gray-900 py-4 px-3 sm:px-6 select-none font-sans">
      <div className="max-w-[1700px] mx-auto space-y-4">
        {/* Header Quầy POS */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#034ea2] flex items-center justify-center text-white shadow-md shadow-blue-900/20 shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-tight">
                  Quầy Bán Vé & Bắp Nước (Box Office POS Terminal)
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ONLINE
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Thu ngân: <strong>{currentUser.name}</strong> • Vị trí: <strong>{currentUser.meta?.station || 'Quầy 02 Sảnh Chính'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Nút Mở Cửa Sổ Màn Hình Phụ (Second Monitor) */}
            <button
              type="button"
              onClick={openSecondScreenWindow}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Mở màn hình khách hàng sang cửa sổ độc lập thứ 2 (dành cho máy tính cắm 2 màn hình vật lý)"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#034ea2]" />
              <span>Xuất Cửa Sổ Màn Hình Phụ</span>
            </button>
          </div>
        </div>

        {/* ================= DUAL-SCREEN WORKSTATION BỐ CỤC 2 MÀN HÌNH ================= */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* MÀN HÌNH 1: BÀN LÀM VIỆC THU NGÂN (CASHIER TERMINAL - 8 CỘT) */}
          <div className="xl:col-span-8 space-y-4">
            {/* Thanh Chọn Phim & Suất Chiếu Nhanh (Touch Buttons) */}
            <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase text-gray-700 tracking-wider">
                  1. Chọn Phim & Suất Chiếu Cho Khách
                </span>
                <span className="text-xs font-bold text-[#034ea2] font-mono">
                  {selectedMovie.title} ({currentShowtime.roomName} • {currentShowtime.time})
                </span>
              </div>

              {/* Phim Carousel Cards */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {moviesData.map((m) => {
                  const isSelected = selectedMovie.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMovie(m)}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-left shrink-0 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/80 border-[#034ea2] shadow-xs ring-1 ring-[#034ea2]'
                          : 'bg-gray-50/80 hover:bg-white border-gray-200 text-gray-700'
                      }`}
                    >
                      <img
                        src={m.posterUrl}
                        alt={m.title}
                        className="w-8 h-11 object-cover rounded shadow-2xs shrink-0"
                      />
                      <div className="min-w-0 pr-1">
                        <span className="text-xs font-bold text-gray-900 block truncate max-w-[130px]">
                          {m.title}
                        </span>
                        <span className="text-[10px] text-gray-500 font-mono">
                          {m.duration}p • {m.formats[0]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Suất chiếu buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-gray-100 overflow-x-auto">
                <span className="text-[11px] font-bold text-gray-500 shrink-0">Suất:</span>
                {showtimesData.slice(0, 5).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedShowtimeId(st.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black font-mono transition-all cursor-pointer shrink-0 ${
                      selectedShowtimeId === st.id
                        ? 'bg-[#034ea2] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {st.time} ({st.roomName})
                  </button>
                ))}
              </div>
            </div>

            {/* Khung Sơ Đồ Ghế Phòng Chiếu & Menu Bắp Nước */}
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('seats')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      activeTab === 'seats'
                        ? 'bg-[#034ea2] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:text-black'
                    }`}
                  >
                    Sơ Đồ Ghế Phòng Chiếu ({selectedSeats.length} Ghế)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fnb')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      activeTab === 'fnb'
                        ? 'bg-[#f26b38] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:text-black'
                    }`}
                  >
                    Bắp Nước & Combo ({fnbCart.reduce((s, i) => s + i.qty, 0)} Món)
                  </button>
                </div>

                {selectedSeats.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSeats([])}
                    className="text-xs text-red-500 hover:underline font-bold cursor-pointer"
                  >
                    Hủy Chọn Ghế
                  </button>
                )}
              </div>

              {activeTab === 'seats' ? (
                /* TAB 1: SƠ ĐỒ GHẾ CHI TIẾT */
                <div className="bg-[#f8f9fa] rounded-2xl p-4 border border-gray-200 shadow-inner overflow-hidden">
                  <div className="text-center pb-2">
                    <span className="text-[11px] font-mono font-bold text-gray-500 uppercase">
                      MÀN HÌNH CHIẾU • {currentShowtime.roomName}
                    </span>
                  </div>

                  <div className="scale-90 sm:scale-100 origin-top">
                    <ScreenCurved />
                  </div>

                  <div className="mt-2 scale-90 sm:scale-100 origin-top overflow-x-auto">
                    <SeatMatrix
                      seatMap={seatMap}
                      selectedSeats={selectedSeats}
                      isDisabled={false}
                      onSelectSeat={handleSeatClick}
                    />
                  </div>

                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <SeatLegend
                      priceStandard={currentShowtime.priceStandard || 95000}
                      priceVip={currentShowtime.priceVip || 120000}
                      priceCouple={currentShowtime.priceCouple || 220000}
                    />
                  </div>
                </div>
              ) : (
                /* TAB 2: DANH MỤC BẮP NƯỚC CÔNG NGHIỆP */
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {fnbItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addFnbToCart(item)}
                      className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 hover:border-[#f26b38] hover:bg-white hover:shadow-xs transition-all text-left flex flex-col justify-between min-h-[115px] cursor-pointer group active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-black text-gray-500 uppercase px-2 py-0.5 rounded bg-white border border-gray-200">
                          {item.code}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            item.stock < 20 ? 'bg-red-100 text-red-700' : 'bg-white text-gray-600'
                          }`}
                        >
                          Kho: {item.stock}
                        </span>
                      </div>

                      <div className="pt-2">
                        <h4 className="text-xs font-bold text-gray-800 leading-tight group-hover:text-[#f26b38] transition-colors line-clamp-2">
                          {item.name}
                        </h4>
                        <span className="text-xs font-black text-[#f26b38] font-mono mt-1 block">
                          {item.price.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* MÀN HÌNH 2: MÀN HÌNH PHỤ KHÁCH HÀNG LIVE DUAL-DISPLAY (CUSTOMER FACING LCD - 4 CỘT) */}
          <div className="xl:col-span-4 space-y-4">
            {/* Khung Màn Hình LCD Phụ Hướng Về Phía Khách (Always-On Synchronized Display) */}
            <div className="rounded-3xl bg-[#0d1017] text-white border-4 border-gray-800 shadow-2xl overflow-hidden flex flex-col justify-between min-h-[640px]">
              {/* Bezel Top Bar Màn hình phụ */}
              <div className="px-4 py-3 bg-black/90 border-b border-white/10 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[11px] font-mono font-black text-gray-300 uppercase tracking-wider">
                    MÀN HÌNH KHÁCH HÀNG (LIVE MIRROR)
                  </span>
                </div>
                <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded">
                  ALWAYS ON
                </span>
              </div>

              {/* Nội dung trên màn hình khách xem */}
              <div className="p-4 space-y-3.5 flex-1 overflow-y-auto">
                {/* Thông tin phim đang hiển thị cho khách */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <img
                    src={selectedMovie.posterUrl}
                    alt={selectedMovie.title}
                    className="w-12 h-16 object-cover rounded shadow-md shrink-0 border border-white/20"
                  />
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase text-[#f26b38] block tracking-wider">
                      PHIM QUÝ KHÁCH ĐANG CHỌN
                    </span>
                    <h4 className="text-xs font-black text-white truncate leading-tight mt-0.5">
                      {selectedMovie.title}
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {currentShowtime.roomName} • Suất: <strong className="text-orange-400">{currentShowtime.time}</strong>
                    </p>
                  </div>
                </div>

                {/* Vị trí ghế đang chọn hiển thị to rõ cho khách */}
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[10px] font-mono text-gray-400 uppercase">GHẾ QUÝ KHÁCH CHỌN:</span>
                    <span className="text-sm font-black text-[#f26b38] font-mono">
                      {selectedSeats.length > 0 ? `${selectedSeats.length} Ghế` : 'Chưa chọn'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedSeats.length > 0 ? (
                      selectedSeats.map((s) => (
                        <span
                          key={s.id}
                          className="px-2.5 py-1 rounded-md text-xs font-mono font-black bg-[#f26b38] text-white shadow-xs animate-pulse"
                        >
                          {s.label}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-gray-500 italic">Vui lòng chỉ tay hoặc báo nhân viên chọn ghế...</span>
                    )}
                  </div>
                </div>

                {/* Danh sách F&B đang chọn */}
                {fnbCart.length > 0 && (
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                    <span className="text-[10px] font-mono text-gray-400 uppercase block">BẮP NƯỚC ĐÃ CHỌN:</span>
                    <div className="space-y-1 text-xs">
                      {fnbCart.map((c) => (
                        <div key={c.id} className="flex justify-between text-[11px] text-gray-300">
                          <span className="truncate max-w-[170px]">{c.name} x{c.qty}</span>
                          <span className="font-mono text-orange-400">{(c.price * c.qty).toLocaleString('vi-VN')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tổng thanh toán hiển thị lớn cho khách */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-950/60 to-orange-950/60 border border-white/15 flex items-baseline justify-between">
                  <span className="text-xs font-bold text-gray-300 uppercase">TỔNG TIỀN:</span>
                  <span className="text-2xl font-black text-[#f26b38] font-mono tracking-tight">
                    {grandTotal.toLocaleString('vi-VN')} VNĐ
                  </span>
                </div>

                {/* Mã VietQR Thanh Toán Trên Màn Hình Khách */}
                <div className="p-3 rounded-xl bg-white text-gray-900 text-center space-y-1.5 shadow-md">
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-500 block">
                    QUÉT MÃ VIETQR ĐỂ THANH TOÁN
                  </span>
                  <div className="w-24 h-24 mx-auto bg-gray-100 rounded-lg p-1.5 flex items-center justify-center border border-gray-300">
                    <QrCode className="w-20 h-20 text-gray-900" />
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#034ea2] block">
                    CINEM VIETQR • {grandTotal.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>

              {/* Bảng Nút Thao Tác Của Thu Ngân Dưới Chân Màn Hình Phụ */}
              <div className="p-4 bg-gray-900 border-t border-white/10 space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`py-2 px-1 rounded-xl text-center text-xs font-bold transition-all cursor-pointer border ${
                      paymentMethod === 'cash'
                        ? 'bg-emerald-500 text-white border-emerald-400'
                        : 'bg-white/5 border-white/10 text-gray-300'
                    }`}
                  >
                    Tiền Mặt
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qr')}
                    className={`py-2 px-1 rounded-xl text-center text-xs font-bold transition-all cursor-pointer border ${
                      paymentMethod === 'qr'
                        ? 'bg-blue-600 text-white border-blue-400'
                        : 'bg-white/5 border-white/10 text-gray-300'
                    }`}
                  >
                    Quét QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 px-1 rounded-xl text-center text-xs font-bold transition-all cursor-pointer border ${
                      paymentMethod === 'card'
                        ? 'bg-purple-600 text-white border-purple-400'
                        : 'bg-white/5 border-white/10 text-gray-300'
                    }`}
                  >
                    Quẹt Thẻ
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={selectedSeats.length === 0 && fnbCart.length === 0}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#f26b38] to-[#d9531e] text-white font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-orange-500/30 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Xác Nhận & In Vé Nhiệt Cho Khách</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL IN HÓA ĐƠN NHIỆT MÔ PHỎNG ================= */}
      <AnimatePresence>
        {receiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 p-6 space-y-4 font-mono select-text text-gray-900"
            >
              <div className="flex justify-between items-center pb-2 border-b border-dashed border-gray-300">
                <span className="text-xs font-bold text-gray-500">HÓA ĐƠN RẠP IN NHIỆT</span>
                <button
                  type="button"
                  onClick={() => setReceiptModal(null)}
                  className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-black cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-tight text-gray-900">
                  RẠP CHIẾU PHIM CINEM
                </h3>
                <p className="text-[11px] text-gray-500">CN: Nguyễn Huệ, Quận 1, TP.HCM</p>
                <p className="text-[10px] text-gray-400">Mã Vé: {receiptModal.receiptNo}</p>
                <p className="text-[10px] text-gray-400">{receiptModal.time}</p>
                <p className="text-[10px] text-gray-400">Thu ngân: {receiptModal.cashier}</p>
              </div>

              {receiptModal.movieTitle && (
                <div className="pt-2 border-t border-dashed border-gray-300 text-xs space-y-0.5">
                  <p className="font-black text-gray-900">{receiptModal.movieTitle}</p>
                  <p className="text-[11px] text-gray-600">
                    {receiptModal.roomName} • {receiptModal.showtime}
                  </p>
                  <p className="text-[11px] font-bold text-[#f26b38]">Ghế: {receiptModal.seats}</p>
                </div>
              )}

              {receiptModal.fnbItems && receiptModal.fnbItems.length > 0 && (
                <div className="pt-2 border-t border-dashed border-gray-300 space-y-1 text-xs">
                  {receiptModal.fnbItems.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-[11px]">
                      <span className="truncate max-w-[190px]">{it.name} x{it.qty}</span>
                      <span className="font-bold">{(it.price * it.qty).toLocaleString('vi-VN')}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-dashed border-gray-300 flex justify-between items-center text-xs font-bold">
                <span>TỔNG TIỀN:</span>
                <span className="text-sm font-black text-gray-900">
                  {receiptModal.total.toLocaleString('vi-VN')} VNĐ
                </span>
              </div>

              <div className="text-[10px] text-gray-500 text-center pt-1 border-t border-dashed border-gray-300">
                <p>Phương thức: {receiptModal.method}</p>
                <p className="pt-1 text-emerald-600 font-bold">✓ ĐÃ HOÀN TẤT GIAO DỊCH VÀ TRỪ KHO</p>
              </div>

              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold uppercase transition-colors cursor-pointer"
              >
                Đóng & In Lượt Tiếp Theo
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
