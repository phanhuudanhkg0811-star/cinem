import React from 'react';
import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';

function SeatItemComponent({
  seat,
  isSelected,
  isDisabled,
  onSelect,
}) {
  const isBooked = seat.status === 'booked';
  const isLocked = seat.status === 'locked';
  const isVip = seat.type === 'vip';
  const isCouple = seat.type === 'couple';

  // Base colors & styling for clear contrast
  let colorClasses = 'bg-white text-gray-700 border-2 border-gray-300 hover:border-[#034ea2] hover:text-[#034ea2] shadow-2xs';

  if (isVip) {
    colorClasses = 'bg-orange-50/70 text-[#f26b38] border-2 border-[#f26b38] hover:bg-orange-100 font-extrabold shadow-2xs';
  } else if (isCouple) {
    colorClasses = 'bg-pink-50 text-pink-700 border-2 border-pink-400 hover:bg-pink-100 font-extrabold shadow-2xs';
  }

  if (isSelected) {
    colorClasses = 'bg-[#f26b38] text-white border-2 border-[#d9531e] font-black shadow-md scale-105';
  } else if (isBooked) {
    colorClasses = 'bg-gray-200/80 text-gray-400 border border-gray-300 cursor-not-allowed opacity-60';
  } else if (isLocked) {
    colorClasses = 'bg-amber-100 text-amber-700 border border-amber-300 cursor-not-allowed opacity-75';
  }

  // Size
  const sizeClasses = isCouple
    ? 'w-20 sm:w-24 h-8 sm:h-9 text-[11px] sm:text-xs'
    : 'w-8 h-8 sm:w-9 sm:h-9 text-[11px] sm:text-xs';

  return (
    <motion.button
      type="button"
      disabled={isBooked || isLocked || isDisabled}
      onClick={() => onSelect(seat)}
      whileHover={isBooked || isLocked || isDisabled ? {} : { scale: 1.08 }}
      whileTap={isBooked || isLocked || isDisabled ? {} : { scale: 0.94 }}
      className={`rounded-t-lg rounded-b-xs font-bold font-mono transition-all flex items-center justify-center select-none ${sizeClasses} ${colorClasses} cursor-pointer relative cinema-seat-chair`}
      title={
        isBooked
          ? `Ghế ${seat.id} (Đã có người mua)`
          : isLocked
          ? `Ghế ${seat.id} (Đang giữ chỗ)`
          : `Ghế ${seat.label} - ${isVip ? 'VIP' : isCouple ? 'Ghế Đôi Sweetbox' : 'Thường'}`
      }
    >
      {isSelected ? (
        <span className="flex items-center gap-0.5">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
          <span>{seat.number}</span>
        </span>
      ) : isBooked ? (
        <X className="w-3.5 h-3.5 text-gray-400" />
      ) : isCouple ? (
        <span>{seat.label}</span>
      ) : (
        <span>{seat.number}</span>
      )}
    </motion.button>
  );
}

export const SeatItem = React.memo(SeatItemComponent, (prevProps, nextProps) => {
  return (
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isDisabled === nextProps.isDisabled &&
    prevProps.seat.status === nextProps.seat.status &&
    prevProps.seat.id === nextProps.seat.id
  );
});

export default SeatItem;
