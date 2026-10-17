import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Popcorn, Plus, Minus, X, ArrowRight, Sparkles } from 'lucide-react';
import fnbData from '../../mock/fnbCombos.json';

export default function FnBComboModal({
  isOpen,
  seatTotal,
  onClose,
  onConfirm,
}) {
  // Lưu số lượng combo: { "fnb-1": 1, "fnb-2": 0, ... }
  const [quantities, setQuantities] = useState({});

  if (!isOpen) return null;

  const handleIncrease = (id) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  const handleDecrease = (id) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, (prev[id] || 0) - 1),
    }));
  };

  // Tính tổng tiền bắp nước
  const fnbTotal = fnbData.reduce((sum, item) => {
    const qty = quantities[item.id] || 0;
    return sum + item.price * qty;
  }, 0);

  // Danh sách các combo được chọn kèm số lượng > 0
  const selectedItems = fnbData
    .filter((item) => (quantities[item.id] || 0) > 0)
    .map((item) => ({
      ...item,
      quantity: quantities[item.id],
    }));

  const grandTotal = seatTotal + fnbTotal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 30 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-2xl bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
              <Popcorn className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Combo Bắp Nước Chuẩn Rạp</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Ưu Đãi Rạp
                </span>
              </h3>
              <p className="text-xs text-slate-400">Chọn thêm bắp rang nóng hổi & nước ngọt để tận hưởng trọn vẹn bộ phim</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Combo Cards List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1 scrollbar-thin scrollbar-thumb-slate-700">
          {fnbData.map((item) => {
            const qty = quantities[item.id] || 0;

            return (
              <div
                key={item.id}
                className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-center gap-4 ${
                  qty > 0
                    ? 'bg-rose-950/30 border-rose-500/50 shadow-md shadow-rose-950/40'
                    : 'glass-card bg-slate-950/50 border-white/5 hover:border-white/20'
                }`}
              >
                {/* Combo Image */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 bg-slate-900 border border-white/10 relative">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/80 text-amber-300">
                    {item.badge}
                  </span>
                </div>

                {/* Details */}
                <div className="flex-1 text-center sm:text-left space-y-1">
                  <h4 className="text-sm font-bold text-white">{item.name}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                  <div className="text-sm font-black text-rose-400 font-mono pt-1">
                    {item.price.toLocaleString('vi-VN')} đ
                  </div>
                </div>

                {/* Quantity Stepper */}
                <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => handleDecrease(item.id)}
                    disabled={qty === 0}
                    className="w-8 h-8 rounded-lg bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <span className="w-8 text-center font-bold text-sm text-white font-mono">
                    {qty}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleIncrease(item.id)}
                    className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center hover:bg-rose-500 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Summary & Actions */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-slate-950/90 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left text-xs text-slate-300 space-y-0.5">
            <div>
              Tiền vé: <span className="font-mono text-white font-bold">{seatTotal.toLocaleString('vi-VN')} đ</span>
            </div>
            {fnbTotal > 0 && (
              <div>
                Tiền bắp nước: <span className="font-mono text-amber-400 font-bold">+{fnbTotal.toLocaleString('vi-VN')} đ</span>
              </div>
            )}
            <div className="text-sm font-black text-white pt-0.5">
              Tổng thanh toán: <span className="text-rose-400 text-base">{grandTotal.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onConfirm([])}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              Bỏ qua (Không mua)
            </button>

            <button
              type="button"
              onClick={() => onConfirm(selectedItems)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-500 active:scale-95 transition-all shadow-md shadow-rose-600/30 cursor-pointer"
            >
              <span>Thanh Toán Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
