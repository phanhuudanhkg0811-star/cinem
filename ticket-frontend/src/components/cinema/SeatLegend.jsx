import { Check, X } from 'lucide-react';

export default function SeatLegend({ priceStandard, priceVip, priceCouple }) {
  return (
    <div className="max-w-4xl mx-auto px-4 mt-6">
      <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-xs flex flex-wrap items-center justify-center gap-5 sm:gap-7 text-xs font-bold text-gray-700">
        {/* Ghế Thường */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-xs bg-white border-2 border-gray-300 shadow-2xs" />
          <span>Ghế Thường ({((priceStandard || 90000) / 1000).toFixed(0)}k)</span>
        </div>

        {/* Ghế VIP */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-xs bg-orange-50 border-2 border-[#f26b38] shadow-2xs" />
          <span className="text-[#f26b38]">Ghế VIP ({((priceVip || 120000) / 1000).toFixed(0)}k)</span>
        </div>

        {/* Ghế Đôi */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-5 rounded-t-md rounded-b-xs bg-pink-50 border-2 border-pink-400 shadow-2xs" />
          <span className="text-pink-700">Ghế Đôi ({((priceCouple || 240000) / 1000).toFixed(0)}k)</span>
        </div>

        {/* Ghế Đang Chọn */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-xs bg-[#f26b38] text-white flex items-center justify-center font-black">
            <Check className="w-3 h-3 stroke-[3]" />
          </div>
          <span className="text-gray-900">Đang Chọn</span>
        </div>

        {/* Ghế Đã Bán */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-xs bg-gray-200 border border-gray-300 flex items-center justify-center text-gray-400">
            <X className="w-3 h-3" />
          </div>
          <span className="text-gray-400">Đã Bán</span>
        </div>

        {/* Ghế Đang Giữ Chỗ */}
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-t-md rounded-b-xs bg-amber-100 border border-amber-300" />
          <span className="text-amber-700">Đang Giữ Chỗ</span>
        </div>
      </div>
    </div>
  );
}
