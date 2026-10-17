import { useState } from 'react';
import { motion } from 'motion/react';
import { Popcorn, Plus, Minus, X, ArrowRight } from 'lucide-react';
import fnbData from '../../mock/fnbCombos.json';

export default function FnBComboModal({
  isOpen,
  seatTotal,
  onClose,
  onConfirm,
}) {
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

  const fnbTotal = fnbData.reduce((sum, item) => {
    const qty = quantities[item.id] || 0;
    return sum + item.price * qty;
  }, 0);

  const selectedItems = fnbData
    .filter((item) => (quantities[item.id] || 0) > 0)
    .map((item) => ({
      ...item,
      quantity: quantities[item.id],
    }));

  const grandTotal = seatTotal + fnbTotal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-xl bg-[#13151b] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] bg-[#181a22] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-600/20 text-red-500 flex items-center justify-center border border-red-500/30">
              <Popcorn className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                Bắp Nước & Combo
              </h3>
              <p className="text-[11px] text-zinc-400">Thưởng thức bắp rang bơ nóng hổi và nước giải khát cùng phim</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Combo Cards List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {fnbData.map((item) => {
            const qty = quantities[item.id] || 0;

            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border transition-colors flex items-center gap-3.5 ${
                  qty > 0
                    ? 'bg-[#1e1a1c] border-red-600/50'
                    : 'bg-[#181a22] border-white/[0.05] hover:border-white/15'
                }`}
              >
                {/* Image */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden flex-shrink-0 bg-black relative">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-black/80 text-amber-400">
                    {item.badge}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 space-y-0.5 min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-white truncate">{item.name}</h4>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="text-xs font-bold text-red-400 font-mono pt-0.5">
                    {item.price.toLocaleString('vi-VN')} đ
                  </div>
                </div>

                {/* Stepper */}
                <div className="flex items-center gap-1.5 bg-[#12141a] p-1 rounded-lg border border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => handleDecrease(item.id)}
                    disabled={qty === 0}
                    className="w-7 h-7 rounded bg-zinc-800 text-white flex items-center justify-center hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>

                  <span className="w-6 text-center font-bold text-xs text-white font-mono">
                    {qty}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleIncrease(item.id)}
                    className="w-7 h-7 rounded bg-red-600 text-white flex items-center justify-center hover:bg-red-500 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/[0.08] bg-[#181a22] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-left text-xs text-zinc-300 space-y-0.5 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400">Vé:</span>
              <span className="font-mono text-white font-bold">{seatTotal.toLocaleString('vi-VN')} đ</span>
              {fnbTotal > 0 && (
                <>
                  <span className="text-zinc-400">• Bắp nước:</span>
                  <span className="font-mono text-amber-400 font-bold">+{fnbTotal.toLocaleString('vi-VN')} đ</span>
                </>
              )}
            </div>
            <div className="text-sm font-bold text-white">
              Tổng cộng: <span className="text-red-500 font-black font-mono">{grandTotal.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onConfirm([])}
              className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Bỏ qua
            </button>

            <button
              type="button"
              onClick={() => onConfirm(selectedItems)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition-colors shadow-sm cursor-pointer"
            >
              <span>Thanh Toán</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
