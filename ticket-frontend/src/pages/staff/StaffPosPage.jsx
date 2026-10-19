import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Popcorn, Plus, Minus, Trash2, Printer, CreditCard, Banknote, QrCode, CheckCircle2, ShoppingBag, Film, RefreshCw, X, Monitor, ChevronRight, Check } from 'lucide-react';
import moviesData from '../../mock/movies.json';
import showtimesData from '../../mock/showtimes.json';
import bookingService from '../../services/bookingService';
import ScreenCurved from '../../components/cinema/ScreenCurved';
import SeatMatrix from '../../components/cinema/SeatMatrix';
import SeatLegend from '../../components/cinema/SeatLegend';

export default function StaffPosPage() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' | 'fnb'

  // Phim và suất chiếu đang chọn tại quầy
  const [selectedMovie, setSelectedMovie] = useState(moviesData[0]);
  const [selectedShowtimeId, setSelectedShowtimeId] = useState(1);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Danh mục F&B với tồn kho tự động trừ
  const [fnbItems, setFnbItems] = useState([
    { id: 'c1', name: 'Combo Solo (1 Bắp + 1 Nước)', price: 79000, category: 'combo', stock: 48, image: '🍿' },
    { id: 'c2', name: 'Combo Couple (1 Bắp Lớn + 2 Nước)', price: 109000, category: 'combo', stock: 65, image: '🥤' },
    { id: 'c3', name: 'Combo Family & Party (2 Bắp + 4 Nước)', price: 189000, category: 'combo', stock: 24, image: '🎉' },
    { id: 'c4', name: 'Combo Bom Tấn Limited Cup', price: 149000, category: 'combo', stock: 15, image: '🏆' },
    { id: 'p1', name: 'Bắp Rang Bơ Phô Mai Lớn', price: 55000, category: 'popcorn', stock: 90, image: '🧀' },
    { id: 'p2', name: 'Bắp Rang Bơ Caramel Ngọt', price: 55000, category: 'popcorn', stock: 78, image: '🍯' },
    { id: 'p3', name: 'Bắp Rang Bơ Truyền Thống', price: 45000, category: 'popcorn', stock: 110, image: '🍿' },
    { id: 'd1', name: 'Coca-Cola Tươi 32oz', price: 32000, category: 'drink', stock: 150, image: '🥤' },
    { id: 'd2', name: 'Sprite Chanh Tươi 32oz', price: 32000, category: 'drink', stock: 120, image: '🍋' },
    { id: 'd3', name: 'Nước Khoáng Dasani 500ml', price: 20000, category: 'drink', stock: 200, image: '💧' },
  ]);

  // Giỏ hàng tại quầy (F&B combos)
  const [fnbCart, setFnbCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'qr' | 'card'
  const [receiptModal, setReceiptModal] = useState(null);

  // Màn hình phụ hướng về phía khách hàng (Customer-Facing Display)
  const [showCustomerDisplay, setShowCustomerDisplay] = useState(false);

  // Load sơ đồ ghế khi đổi suất chiếu
  useEffect(() => {
    async function loadSeatMap() {
      const seats = await bookingService.getSeatMap(selectedShowtimeId);
      setSeatMap(seats);
      setSelectedSeats([]); // reset ghế khi đổi suất
    }
    loadSeatMap();
  }, [selectedShowtimeId]);

  // Suất chiếu hiện tại
  const currentShowtime = showtimesData.find((st) => st.id === selectedShowtimeId) || showtimesData[0];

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

  // Thêm F&B vào giỏ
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

    // Lưu vé vào hệ thống vé để nhân viên soát vé quét được ngay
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

    // Mở modal hóa đơn in nhiệt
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

    // Reset giỏ sau thanh toán
    setSelectedSeats([]);
    setFnbCart([]);
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-gray-800 py-5 px-4 sm:px-6 select-none font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top Header: Trạm POS Quầy Bán Vé & Nút Bật Màn Hình Phụ Khách Xem */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#f26b38] flex items-center justify-center text-white shadow-md shadow-orange-500/20 shrink-0">
              <Popcorn className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-tight">
                  Quầy Bán Vé & Bắp Nước (Box Office POS)
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ONLINE
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Thu ngân: <strong>{currentUser.name}</strong> • <strong>{currentUser.meta?.station || 'Quầy Vé #02'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {/* Nút Bật Màn Hình Phụ Cho Khách Xem (Customer Facing Display) */}
            <button
              type="button"
              onClick={() => setShowCustomerDisplay(true)}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-[#034ea2] to-blue-700 hover:brightness-110 text-white shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              title="Mở màn hình hiển thị phụ quay ra ngoài cho khách hàng xem ghế và đơn hàng"
            >
              <Monitor className="w-4 h-4 text-cyan-300 animate-pulse" />
              <span>Màn Hình Khách Xem (Dual-Display)</span>
            </button>

            {/* Toggle Tabs Bán Vé vs Bắp Nước */}
            <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setActiveTab('tickets')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'tickets' ? 'bg-[#034ea2] text-white shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Sơ Đồ Ghế Vé</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('fnb')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'fnb' ? 'bg-[#f26b38] text-white shadow-xs' : 'text-gray-600 hover:text-black'
                }`}
              >
                <Popcorn className="w-3.5 h-3.5" />
                <span>Bắp Nước</span>
              </button>
            </div>
          </div>
        </div>

        {/* POS Grid: Sơ đồ ghế / Bắp nước (8 Cột) + Hóa đơn Order tại quầy (4 Cột) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Cột Trái: SƠ ĐỒ GHẾ TRỰC QUAN HOẶC MENU BẮP NƯỚC (8 Cột) */}
          <div className="lg:col-span-8 space-y-4">
            {activeTab === 'tickets' ? (
              <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
                {/* Bộ chọn Phim & Suất chiếu tại quầy */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-gray-200">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      1. Phim Khách Chọn
                    </label>
                    <select
                      value={selectedMovie.id}
                      onChange={(e) => {
                        const m = moviesData.find((item) => item.id === parseInt(e.target.value, 10));
                        if (m) setSelectedMovie(m);
                      }}
                      className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#034ea2]"
                    >
                      {moviesData.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title} ({m.duration} phút)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      2. Suất Chiếu & Phòng
                    </label>
                    <select
                      value={selectedShowtimeId}
                      onChange={(e) => setSelectedShowtimeId(parseInt(e.target.value, 10))}
                      className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white focus:outline-none focus:border-[#034ea2]"
                    >
                      {showtimesData.slice(0, 4).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.time} • {st.roomName} ({st.format})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* SƠ ĐỒ GHẾ TRỰC QUAN TRỰC TIẾP TẠI QUẦY */}
                <div className="bg-[#f8f9fa] rounded-2xl p-4 border border-gray-200 shadow-inner overflow-hidden">
                  <div className="flex items-center justify-between pb-2">
                    <span className="text-xs font-black uppercase text-gray-700 tracking-wider">
                      Sơ Đồ Ghế Phòng Chiếu: {currentShowtime.roomName}
                    </span>
                    <span className="text-[11px] font-bold text-[#f26b38] bg-orange-100 px-2.5 py-0.5 rounded-full">
                      Đang chọn: {selectedSeats.map((s) => s.label).join(', ') || 'Chưa chọn ghế'}
                    </span>
                  </div>

                  {/* Màn hình cong rạp */}
                  <div className="scale-90 sm:scale-100 origin-top">
                    <ScreenCurved />
                  </div>

                  {/* Ma trận ghế ngồi bấm chọn trực tiếp */}
                  <div className="mt-2 scale-90 sm:scale-100 origin-top overflow-x-auto">
                    <SeatMatrix
                      seatMap={seatMap}
                      selectedSeats={selectedSeats}
                      isDisabled={false}
                      onSelectSeat={handleSeatClick}
                    />
                  </div>

                  {/* Chú thích màu ghế */}
                  <div className="mt-2 pt-2 border-t border-gray-200">
                    <SeatLegend
                      priceStandard={currentShowtime.priceStandard || 95000}
                      priceVip={currentShowtime.priceVip || 120000}
                      priceCouple={currentShowtime.priceCouple || 220000}
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* TAB MENU BẮP NƯỚC */
              <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                  <span className="text-xs font-black uppercase text-gray-700 tracking-wider">
                    Danh Mục Bắp Nước & Tồn Kho (Auto Deduction)
                  </span>
                  <span className="text-xs text-gray-400 font-mono">{fnbItems.length} Mặt Hàng</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {fnbItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addFnbToCart(item)}
                      className="p-3.5 rounded-2xl bg-gray-50/80 border border-gray-200 hover:border-[#f26b38] hover:bg-white hover:shadow-md transition-all text-left flex flex-col justify-between min-h-[120px] cursor-pointer group active:scale-95"
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-2xl">{item.image}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            item.stock < 20 ? 'bg-red-100 text-red-700' : 'bg-white text-gray-600 border border-gray-200'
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
              </div>
            )}
          </div>

          {/* Cột Phải: HÓA ĐƠN & THANH TOÁN TẠI QUẦY (4 Cột) */}
          <div className="lg:col-span-4">
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col justify-between min-h-[540px] space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-[#f26b38]" />
                    <h3 className="font-black text-xs uppercase tracking-wider text-gray-900">
                      Hóa Đơn Tại Quầy
                    </h3>
                  </div>
                  {(selectedSeats.length > 0 || fnbCart.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSeats([]);
                        setFnbCart([]);
                      }}
                      className="text-[11px] text-red-500 hover:underline font-bold cursor-pointer"
                    >
                      Xóa Hết
                    </button>
                  )}
                </div>

                {/* Danh sách vé đã chọn trên sơ đồ */}
                {selectedSeats.length > 0 && (
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black text-[#034ea2]">
                      <span className="truncate max-w-[170px]">{selectedMovie.title}</span>
                      <span className="font-mono">{seatTotal.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <p className="text-[11px] text-gray-600">
                      {currentShowtime.roomName} • {currentShowtime.time}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {selectedSeats.map((s) => (
                        <span
                          key={s.id}
                          className="px-2 py-0.5 rounded text-[10px] font-mono font-black bg-white border border-blue-300 text-blue-900 flex items-center gap-1"
                        >
                          <span>{s.label}</span>
                          <X
                            className="w-3 h-3 text-red-500 cursor-pointer hover:scale-125"
                            onClick={() => handleSeatClick(s)}
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Danh sách F&B trong giỏ */}
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {fnbCart.map((item) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <h5 className="font-bold text-gray-900 truncate">{item.name}</h5>
                        <span className="text-[11px] text-[#f26b38] font-mono font-bold">
                          {(item.price * item.qty).toLocaleString('vi-VN')} đ
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateFnbQty(item.id, -1)}
                          className="w-5 h-5 rounded bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-4 text-center font-mono font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateFnbQty(item.id, 1)}
                          className="w-5 h-5 rounded bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedSeats.length === 0 && fnbCart.length === 0 && (
                  <div className="text-center py-12 text-gray-400 space-y-1">
                    <ShoppingBag className="w-10 h-10 mx-auto text-gray-300" />
                    <p className="text-xs font-bold">Chưa chọn vé hoặc bắp nước</p>
                    <p className="text-[10px]">Nhấp ghế trên sơ đồ hoặc chọn combo bên trái</p>
                  </div>
                )}
              </div>

              {/* Phần Tổng Tiền & Phương thức thanh toán */}
              <div className="space-y-3 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase">Tổng Hóa Đơn:</span>
                  <span className="text-xl font-black text-[#f26b38] font-mono">
                    {grandTotal.toLocaleString('vi-VN')} đ
                  </span>
                </div>

                {/* Phương thức thanh toán quầy */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'cash'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-bold'
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}
                  >
                    <Banknote className="w-4 h-4 mx-auto mb-0.5" />
                    <span className="text-[10px] block font-bold">Tiền Mặt</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qr')}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'qr'
                        ? 'bg-blue-50 border-blue-500 text-blue-800 font-bold'
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}
                  >
                    <QrCode className="w-4 h-4 mx-auto mb-0.5" />
                    <span className="text-[10px] block font-bold">Quét QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-purple-50 border-purple-500 text-purple-800 font-bold'
                        : 'bg-gray-50 border-gray-200 text-gray-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 mx-auto mb-0.5" />
                    <span className="text-[10px] block font-bold">Quẹt Thẻ</span>
                  </button>
                </div>

                {/* Nút In Vé & Hóa Đơn */}
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={selectedSeats.length === 0 && fnbCart.length === 0}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#f26b38] to-[#d9531e] text-white font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Xác Nhận Bán & In Vé Nhiệt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MÀN HÌNH PHỤ CHO KHÁCH XEM (CUSTOMER FACING DISPLAY DUAL-SCREEN) ================= */}
      <AnimatePresence>
        {showCustomerDisplay && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-5xl max-h-[92vh] bg-[#0c0f17] text-white rounded-3xl border border-white/20 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Header Màn Hình Khách Hàng */}
              <div className="px-6 py-4 bg-black/60 border-b border-white/10 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                  <div className="flex items-baseline tracking-tight font-black text-xl">
                    <span className="text-[#034ea2]">CIN</span>
                    <span className="text-[#f26b38]">EM</span>
                    <span className="text-xs text-gray-400 font-extrabold tracking-widest ml-2 uppercase">
                      MÀN HÌNH KHÁCH HÀNG (CUSTOMER DISPLAY)
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCustomerDisplay(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-gray-300 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Đóng Màn Hình Khách</span>
                </button>
              </div>

              {/* Nội dung Màn hình khách nhìn thấy */}
              <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Phía trái: Sơ đồ ghế to rõ ràng để khách chỉ tay chọn ghế (8 Cột) */}
                <div className="lg:col-span-8 bg-[#141824] rounded-2xl p-5 border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-white uppercase">
                        {selectedMovie.title}
                      </h3>
                      <p className="text-xs text-gray-400">
                        {currentShowtime.cinemaName || 'CINEM Nguyễn Huệ'} • {currentShowtime.roomName} • Suất: <strong className="text-orange-400">{currentShowtime.time}</strong>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] font-mono text-gray-400 uppercase block">VỊ TRÍ GHẾ BẠN ĐANG CHỌN</span>
                      <span className="text-base font-black text-[#f26b38] font-mono">
                        {selectedSeats.map((s) => s.label).join(', ') || 'Vui lòng chọn ghế...'}
                      </span>
                    </div>
                  </div>

                  {/* Sơ đồ ghế trực quan chiếu to */}
                  <div className="bg-[#0a0d14] rounded-xl p-4 border border-white/5">
                    <ScreenCurved />
                    <div className="mt-3 overflow-x-auto">
                      <SeatMatrix
                        seatMap={seatMap}
                        selectedSeats={selectedSeats}
                        isDisabled={false}
                        onSelectSeat={handleSeatClick}
                      />
                    </div>
                  </div>
                </div>

                {/* Phía phải: Hóa đơn & Mã QR thanh toán để khách quét bằng điện thoại (4 Cột) */}
                <div className="lg:col-span-4 bg-[#141824] rounded-2xl p-5 border border-white/10 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <span className="text-xs font-black uppercase text-gray-400 tracking-wider block pb-2 border-b border-white/10">
                      CHI TIẾT ĐƠN HÀNG CỦA BẠN
                    </span>

                    {/* Danh sách vé */}
                    {selectedSeats.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>Vé xem phim ({selectedSeats.length} ghế)</span>
                          <span className="text-orange-400 font-mono">{seatTotal.toLocaleString('vi-VN')} đ</span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          Ghế: {selectedSeats.map((s) => s.label).join(', ')}
                        </p>
                      </div>
                    )}

                    {/* Danh sách F&B */}
                    {fnbCart.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>Bắp Nước & Combo</span>
                          <span className="text-orange-400 font-mono">{fnbTotal.toLocaleString('vi-VN')} đ</span>
                        </div>
                        {fnbCart.map((c) => (
                          <p key={c.id} className="text-[11px] text-gray-400 flex justify-between">
                            <span>{c.name} x{c.qty}</span>
                            <span>{(c.price * c.qty).toLocaleString('vi-VN')}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-400 uppercase">TỔNG CỘNG:</span>
                      <span className="text-xl font-black text-[#f26b38] font-mono">
                        {grandTotal.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>

                  {/* Mã QR Thanh Toán Chuyển Khoản Ngân Hàng Tại Quầy */}
                  <div className="p-4 rounded-xl bg-white text-gray-900 text-center space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 block">
                      QUÉT MÃ VIETQR ĐỂ THANH TOÁN
                    </span>
                    <div className="w-28 h-28 mx-auto bg-gray-100 rounded-lg p-2 flex items-center justify-center border border-gray-300 shadow-inner">
                      <QrCode className="w-24 h-24 text-gray-900" />
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#034ea2] block">
                      CINEM BANK • {grandTotal.toLocaleString('vi-VN')} VNĐ
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= MODAL IN HÓA ĐƠN NHIỆT MÔ PHỎNG ================= */}
      <AnimatePresence>
        {receiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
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
