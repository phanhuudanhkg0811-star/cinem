import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Popcorn, Plus, Minus, Trash2, Printer, CreditCard, Banknote, QrCode, CheckCircle2, ShoppingBag, Film, RefreshCw, X } from 'lucide-react';
import moviesData from '../../mock/movies.json';

export default function StaffPosPage() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('fnb'); // 'fnb' | 'tickets'

  // Danh mục F&B với số lượng tồn kho (Inventory)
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

  // Giỏ hàng tại quầy
  const [cart, setCart] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(moviesData[0]);
  const [selectedShowtime, setSelectedShowtime] = useState('19:30');
  const [selectedTicketType, setSelectedTicketType] = useState('2D');
  const [selectedSeatLabel, setSelectedSeatLabel] = useState('G08');
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'qr' | 'card'
  const [receiptModal, setReceiptModal] = useState(null);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const addTicketToCart = () => {
    const ticketItem = {
      id: `ticket_${Date.now()}`,
      name: `Vé Phim: ${selectedMovie.title} (${selectedShowtime} • ${selectedSeatLabel})`,
      price: selectedTicketType === 'IMAX' ? 140000 : 95000,
      category: 'ticket',
      image: '🎟️',
    };
    addToCart(ticketItem);
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    // Trừ kho tự động theo Task 4.3 SDP
    setFnbItems((prev) =>
      prev.map((fnb) => {
        const inCart = cart.find((c) => c.id === fnb.id);
        if (inCart) {
          return { ...fnb, stock: Math.max(0, fnb.stock - inCart.qty) };
        }
        return fnb;
      })
    );

    // Mở hóa đơn in nhiệt mô phỏng
    setReceiptModal({
      receiptNo: `POS-${Math.floor(100000 + Math.random() * 900000)}`,
      time: new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN'),
      cashier: currentUser.name,
      items: [...cart],
      total: totalAmount,
      method: paymentMethod === 'cash' ? 'Tiền Mặt (Cash)' : paymentMethod === 'qr' ? 'Chuyển Khoản QR' : 'Thẻ Ngân Hàng POS',
    });

    setCart([]);
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-gray-800 py-6 px-4 sm:px-6 select-none font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Header: Trạm POS Quầy Bán Vé & Bắp Nước */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#f26b38] flex items-center justify-center text-white shadow-md shadow-orange-500/20">
              <Popcorn className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-gray-900 uppercase tracking-tight">
                  Quầy Bán Vé & Bắp Nước (Box Office POS)
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  CA HOẠT ĐỘNG
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Thu ngân: <strong>{currentUser.name}</strong> • Vị trí: <strong>{currentUser.meta?.station || 'Quầy 02'}</strong>
              </p>
            </div>
          </div>

          {/* Toggle Module Tab */}
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl border border-gray-200">
            <button
              type="button"
              onClick={() => setActiveTab('fnb')}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'fnb' ? 'bg-[#f26b38] text-white shadow-xs' : 'text-gray-600 hover:text-black'
              }`}
            >
              <Popcorn className="w-4 h-4" />
              <span>Bắp Nước & Combo</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'tickets' ? 'bg-[#034ea2] text-white shadow-xs' : 'text-gray-600 hover:text-black'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Bán Vé Nhanh Tại Quầy</span>
            </button>
          </div>
        </div>

        {/* POS Grid: Menu Món / Chọn Vé (7 Cột) + Hóa Đơn Order (5 Cột) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Cột Trái: Menu Món / Bán Vé (7 Cột) */}
          <div className="lg:col-span-7">
            {activeTab === 'fnb' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <span className="text-xs font-black uppercase text-gray-700 tracking-wider">
                    Danh Mục Bắp Nước & Tồn Kho (Auto Deduction)
                  </span>
                  <span className="text-xs text-gray-400 font-mono">
                    {fnbItems.length} Mặt Hàng
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {fnbItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addToCart(item)}
                      className="p-3.5 rounded-2xl bg-white border border-gray-200/90 hover:border-[#f26b38] hover:shadow-md transition-all text-left flex flex-col justify-between min-h-[120px] cursor-pointer group active:scale-95"
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-2xl">{item.image}</span>
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          item.stock < 20 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                        }`}>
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
            ) : (
              /* Tab Bán Vé Nhanh Tại Quầy */
              <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
                <span className="text-xs font-black uppercase text-gray-700 tracking-wider block">
                  Bán Vé Tại Chỗ Cho Khách Vãng Lai
                </span>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                      1. Chọn Phim Chiếu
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                        2. Suất Chiếu
                      </label>
                      <select
                        value={selectedShowtime}
                        onChange={(e) => setSelectedShowtime(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white focus:outline-none"
                      >
                        <option value="19:30">19:30 (Phòng IMAX 01)</option>
                        <option value="20:00">20:00 (Phòng Dolby 02)</option>
                        <option value="21:15">21:15 (Phòng Chiếu 03)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                        3. Định Dạng & Ghế Nhanh
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={selectedTicketType}
                          onChange={(e) => setSelectedTicketType(e.target.value)}
                          className="flex-1 p-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white"
                        >
                          <option value="2D">2D Tiêu Chuẩn (95K)</option>
                          <option value="IMAX">IMAX Laser (140K)</option>
                        </select>
                        <input
                          type="text"
                          value={selectedSeatLabel}
                          onChange={(e) => setSelectedSeatLabel(e.target.value.toUpperCase())}
                          placeholder="Số ghế (G08)"
                          className="w-20 p-2.5 rounded-xl border border-gray-300 text-xs font-black text-center font-mono uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={addTicketToCart}
                    className="w-full py-3 px-4 rounded-xl bg-[#034ea2] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm Vé Vào Đơn Hàng</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cột Phải: Hóa Đơn & Thanh Toán Tại Quầy (5 Cột) */}
          <div className="lg:col-span-5">
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col justify-between min-h-[500px] space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-[#f26b38]" />
                    <h3 className="font-black text-xs uppercase tracking-wider text-gray-900">
                      Hóa Đơn Tại Quầy
                    </h3>
                  </div>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-[11px] text-red-500 hover:underline font-bold cursor-pointer"
                    >
                      Xóa Hết
                    </button>
                  )}
                </div>

                {/* Danh sách món trong giỏ */}
                {cart.length === 0 ? (
                  <div className="text-center py-16 text-gray-400 space-y-1">
                    <ShoppingBag className="w-10 h-10 mx-auto text-gray-300" />
                    <p className="text-xs font-bold">Chưa có mặt hàng nào</p>
                    <p className="text-[10px]">Bấm chọn combo bắp nước hoặc vé bên trái</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <h5 className="font-bold text-gray-900 truncate">
                            {item.name}
                          </h5>
                          <span className="text-[11px] text-[#f26b38] font-mono font-bold">
                            {(item.price * item.qty).toLocaleString('vi-VN')} đ
                          </span>
                        </div>

                        {/* Tăng giảm số lượng */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            className="w-6 h-6 rounded-md bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-mono font-bold">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            className="w-6 h-6 rounded-md bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Phần Tổng Tiền & Nút Thanh Toán */}
              <div className="space-y-3 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase">Tổng Thanh Toán:</span>
                  <span className="text-xl font-black text-[#f26b38] font-mono">
                    {totalAmount.toLocaleString('vi-VN')} đ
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
                  disabled={cart.length === 0}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#f26b38] to-[#d9531e] text-white font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Thanh Toán & In Vé Nhiệt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL IN HÓA ĐƠN NHIỆT MÔ PHỎNG ================= */}
      <AnimatePresence>
        {receiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 p-6 space-y-4 font-mono select-text"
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

              {/* Receipt Content */}
              <div className="text-center space-y-1">
                <h3 className="text-base font-black tracking-tight text-gray-900">
                  RẠP CHIẾU PHIM CINEM
                </h3>
                <p className="text-[11px] text-gray-500">CN: Nguyễn Huệ, Quận 1, TP.HCM</p>
                <p className="text-[10px] text-gray-400">Số HĐ: {receiptModal.receiptNo}</p>
                <p className="text-[10px] text-gray-400">{receiptModal.time}</p>
                <p className="text-[10px] text-gray-400">Thu ngân: {receiptModal.cashier}</p>
              </div>

              {/* Items List */}
              <div className="pt-2 border-t border-dashed border-gray-300 space-y-1.5 text-xs">
                {receiptModal.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-[11px]">
                    <span className="truncate max-w-[190px]">{it.name} x{it.qty}</span>
                    <span className="font-bold">{(it.price * it.qty).toLocaleString('vi-VN')}</span>
                  </div>
                ))}
              </div>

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
