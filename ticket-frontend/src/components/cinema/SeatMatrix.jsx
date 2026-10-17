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
    <div className="max-w-4xl mx-auto px-2 sm:px-4 mt-4 overflow-x-auto pb-6">
      <div className="min-w-[640px] flex flex-col items-center gap-3">
        {/* Rows A to G */}
        {standardAndVipRows.map((rowLetter) => {
          const rowSeats = seatMap.filter((s) => s.row === rowLetter);
          const isVipRow = ['D', 'E', 'F', 'G'].includes(rowLetter);

          // Chia thành 2 cụm: Cột 1-5 (trái) và Cột 6-10 (phải) với lối đi ở giữa
          const leftSeats = rowSeats.slice(0, 5);
          const rightSeats = rowSeats.slice(5);

          return (
            <div key={rowLetter} className="flex items-center gap-3 sm:gap-4">
              {/* Row Label Left */}
              <span className="w-7 h-7 rounded-full bg-gray-100 border border-gray-200 text-xs font-black text-gray-700 font-mono flex items-center justify-center shrink-0 shadow-2xs">
                {rowLetter}
              </span>

              {/* Left Seat Block (1 - 5) */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {leftSeats.map((seat) => (
                  <SeatItem
                    key={seat.id}
                    seat={seat}
                    isSelected={selectedSeatIds.has(seat.id)}
                    isDisabled={isDisabled}
                    onSelect={onSelectSeat}
                  />
                ))}
              </div>

              {/* Lối đi ở giữa (Center Aisle) */}
              <div className="w-6 sm:w-8 text-center">
                <span className="text-[10px] text-gray-300 font-mono select-none">|</span>
              </div>

              {/* Right Seat Block (6 - 10) */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                {rightSeats.map((seat) => (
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
              <span className="w-7 h-7 rounded-full bg-gray-100 border border-gray-200 text-xs font-black text-gray-700 font-mono flex items-center justify-center shrink-0 shadow-2xs">
                {rowLetter}
              </span>
            </div>
          );
        })}

        {/* Row H (Couple Sweetbox Seats) */}
        <div className="mt-4 pt-4 border-t-2 border-dashed border-gray-200 flex items-center gap-3 sm:gap-4">
          <span className="w-7 h-7 rounded-full bg-pink-100 border border-pink-200 text-xs font-black text-pink-700 font-mono flex items-center justify-center shrink-0">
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

          <span className="w-7 h-7 rounded-full bg-pink-100 border border-pink-200 text-xs font-black text-pink-700 font-mono flex items-center justify-center shrink-0">
            H
          </span>
        </div>
      </div>
    </div>
  );
}
