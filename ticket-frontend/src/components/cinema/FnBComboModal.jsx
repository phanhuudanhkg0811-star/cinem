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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-xl bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#f26b38] flex items-center justify-center">
              <Popcorn className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-gray-900 uppercase">
                Combo Bắp Nước Galaxy
              </h3>
              <p className="text-xs text-gray-500">Thưởng thức bắp rang giòn rụm và nước ngọt thơm ngon</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-black hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Combo Cards List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 bg-[#fcfcfc]">
          {fnbData.map((item) => {
            const qty = quantities[item.id] || 0;

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-all flex items-center gap-3.5 ${
                  qty > 0
                    ? 'bg-orange-50/50 border-[#f26b38] shadow-xs'
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                {/* Image */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden shrink-0 bg-gray-100 relative">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-black bg-[#f26b38] text-white">
                    {item.badge}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 space-y-0.5 min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate">{item.name}</h4>
                  <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="text-xs font-black text-[#f26b38] font-mono pt-0.5">
                    {item.price.toLocaleString('vi-VN')} đ
                  </div>
                </div>

                {/* Stepper */}
                <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-lg border border-gray-200">
                  <button
                    type="button"
                    onClick={() => handleDecrease(item.id)}
                    disabled={qty === 0}
                    className="w-7 h-7 rounded bg-white text-gray-700 flex items-center justify-center hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-2xs font-bold"
                  >
                    <Minus className="w-3 h-3" />
                  </button>

                  <span className="w-6 text-center font-black text-xs text-gray-900 font-mono">
                    {qty}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleIncrease(item.id)}
                    className="w-7 h-7 rounded bg-[#f26b38] text-white flex items-center justify-center hover:bg-[#d9531e] transition-colors cursor-pointer shadow-2xs font-bold"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-left text-xs text-gray-600 space-y-0.5 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">Vé:</span>
              <span className="font-mono text-gray-900 font-bold">{seatTotal.toLocaleString('vi-VN')} đ</span>
              {fnbTotal > 0 && (
                <>
                  <span className="text-gray-400">• Bắp nước:</span>
                  <span className="font-mono text-[#f26b38] font-bold">+{fnbTotal.toLocaleString('vi-VN')} đ</span>
                </>
              )}
            </div>
            <div className="text-sm font-bold text-gray-900">
              Tổng thanh toán: <span className="text-[#f26b38] font-black font-mono text-base">{grandTotal.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onConfirm([])}
              className="px-4 py-2 rounded-lg text-xs font-bold text-gray-500 hover:text-black transition-colors cursor-pointer"
            >
              Bỏ qua combo
            </button>

            <button
              type="button"
              onClick={() => onConfirm(selectedItems)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold bg-[#f26b38] hover:bg-[#d9531e] text-white transition-colors shadow-md shadow-orange-500/25 cursor-pointer uppercase tracking-wider"
            >
              <span>Thanh Toán Ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
