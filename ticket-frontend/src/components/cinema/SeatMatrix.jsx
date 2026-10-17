import React, { useMemo } from 'react';
import SeatItem from './SeatItem';

export default function SeatMatrix({
  seatMap,
  selectedSeats,
  isDisabled,
  onSelectSeat,
}) {
  // Hash set để kiểm tra ghế đã chọn với độ phức tạp O(1)
  const selectedSeatIds = useMemo(
    () => new Set(selectedSeats.map((s) => s.id)),
    [selectedSeats]
  );

  const standardAndVipRows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  return (
    <div className="max-w-4xl mx-auto px-4 mt-6 overflow-x-auto pb-6">
      <div className="min-w-[620px] flex flex-col items-center gap-2.5">
        {/* Rows A to G */}
        {standardAndVipRows.map((rowLetter) => {
          const rowSeats = seatMap.filter((s) => s.row === rowLetter);

          return (
            <div key={rowLetter} className="flex items-center gap-2 sm:gap-3">
              {/* Row Label Left */}
              <span className="w-5 text-xs font-bold text-slate-400 font-mono text-center">
                {rowLetter}
              </span>

              {/* Seat Row */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {rowSeats.map((seat) => (
                  <SeatItem
                    key={seat.id}
                    seat={seat}
                    isSelected={selectedSeatIds.has(seat.id)}
                    isDisabled={isDisabled}
                    onSelect={onSelectSeat}
                  />
                ))}
              </div>

              {/* Row Label Right */}
              <span className="w-5 text-xs font-bold text-slate-400 font-mono text-center">
                {rowLetter}
              </span>
            </div>
          );
        })}

        {/* Row H (Couple Sweetbox Seats) */}
        <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2 sm:gap-3">
          <span className="w-5 text-xs font-bold text-rose-400 font-mono text-center">
            H
          </span>

          <div className="flex items-center gap-2 sm:gap-3">
            {seatMap
              .filter((s) => s.row === 'H')
              .map((seat) => (
                <SeatItem
                  key={seat.id}
                  seat={seat}
                  isSelected={selectedSeatIds.has(seat.id)}
                  isDisabled={isDisabled}
                  onSelect={onSelectSeat}
                />
              ))}
          </div>

          <span className="w-5 text-xs font-bold text-rose-400 font-mono text-center">
            H
          </span>
        </div>
      </div>
    </div>
  );
}
