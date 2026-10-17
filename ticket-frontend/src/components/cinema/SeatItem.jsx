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

  // Base styling
  let colorClasses = 'bg-slate-800/90 text-slate-300 border-white/10 hover:border-white/40 hover:bg-slate-700';

  if (isVip) {
    colorClasses = 'bg-amber-950/40 text-amber-200 border-amber-500/30 hover:border-amber-400 hover:bg-amber-900/60 shadow-sm shadow-amber-950/30';
  } else if (isCouple) {
    colorClasses = 'bg-rose-950/30 text-rose-300 border-rose-500/30 hover:border-rose-400 hover:bg-rose-900/50';
  }

  if (isSelected) {
    colorClasses = 'bg-rose-600 text-white border-rose-400 shadow-md shadow-rose-600/50 font-black';
  } else if (isBooked) {
    colorClasses = 'bg-slate-950 text-slate-600 border-white/5 cursor-not-allowed opacity-35';
  } else if (isLocked) {
    colorClasses = 'bg-amber-500/20 text-amber-500 border-amber-500/30 cursor-not-allowed opacity-75 animate-pulse';
  }

  // Size styles
  const sizeClasses = isCouple
    ? 'w-16 sm:w-20 h-8 text-[10px] gap-1'
    : 'w-7 h-7 sm:w-8 sm:h-8 text-[10px] sm:text-xs';

  return (
    <motion.button
      type="button"
      disabled={isBooked || isLocked || isDisabled}
      onClick={() => onSelect(seat)}
      whileHover={isBooked || isLocked || isDisabled ? {} : { scale: 1.15 }}
      whileTap={isBooked || isLocked || isDisabled ? {} : { scale: 0.88 }}
      transition={{ type: 'spring', stiffness: 450, damping: 25 }}
      className={`rounded-lg font-bold font-mono border transition-colors flex items-center justify-center select-none ${sizeClasses} ${colorClasses}`}
      title={
        isBooked
          ? `Ghế ${seat.id} (Đã có người mua)`
          : isLocked
          ? `Ghế ${seat.id} (Đang được giữ chỗ tạm thời)`
          : `Ghế ${seat.label} (${isVip ? 'VIP' : isCouple ? 'Đôi' : 'Thường'})`
      }
    >
      {isCouple ? `💑 ${seat.number}` : seat.number}
    </motion.button>
  );
}

// Optimization: bọc React.memo để chỉ re-render chiếc ghế có thay đổi trạng thái
export const SeatItem = React.memo(SeatItemComponent, (prevProps, nextProps) => {
  return (
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isDisabled === nextProps.isDisabled &&
    prevProps.seat.status === nextProps.seat.status &&
    prevProps.seat.id === nextProps.seat.id
  );
});

export default SeatItem;
