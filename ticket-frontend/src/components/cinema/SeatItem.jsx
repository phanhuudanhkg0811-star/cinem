import React from 'react';
import { motion } from 'motion/react';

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

  // Base colors
  let colorClasses = 'bg-[#1b1e2a] text-zinc-300 border-white/10 hover:border-zinc-400 hover:bg-[#252a3a]';

  if (isVip) {
    colorClasses = 'bg-amber-950/40 text-amber-200 border-amber-600/40 hover:border-amber-400 hover:bg-amber-900/40';
  } else if (isCouple) {
    colorClasses = 'bg-rose-950/30 text-rose-200 border-rose-600/40 hover:border-rose-400 hover:bg-rose-900/40';
  }

  if (isSelected) {
    colorClasses = 'bg-red-600 text-white border-red-500 font-black shadow-sm';
  } else if (isBooked) {
    colorClasses = 'bg-[#0d0e12] text-zinc-600 border-white/[0.03] cursor-not-allowed opacity-35';
  } else if (isLocked) {
    colorClasses = 'bg-amber-500/20 text-amber-500 border-amber-500/30 cursor-not-allowed opacity-75';
  }

  // Size
  const sizeClasses = isCouple
    ? 'w-16 sm:w-20 h-8 text-[10px]'
    : 'w-7 h-7 sm:w-8 sm:h-8 text-[10px] sm:text-xs';

  return (
    <motion.button
      type="button"
      disabled={isBooked || isLocked || isDisabled}
      onClick={() => onSelect(seat)}
      whileHover={isBooked || isLocked || isDisabled ? {} : { scale: 1.1 }}
      whileTap={isBooked || isLocked || isDisabled ? {} : { scale: 0.92 }}
      className={`rounded-md font-bold font-mono border transition-colors flex items-center justify-center select-none ${sizeClasses} ${colorClasses} cursor-pointer`}
      title={
        isBooked
          ? `Ghế ${seat.id} (Đã bán)`
          : isLocked
          ? `Ghế ${seat.id} (Đang giữ chỗ)`
          : `Ghế ${seat.label} (${isVip ? 'VIP' : isCouple ? 'Ghế đôi' : 'Thường'})`
      }
    >
      {seat.number}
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
