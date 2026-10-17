/**
 * Generates an 8x10 cinema seat layout with realistic seat categories and statuses.
 * Rows A-C: Standard
 * Rows D-G: VIP (sweet spot)
 * Row H: Couple (Sweetbox)
 */
export function generateSeatMap(showtimeId = 'st-101') {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const cols = 10;
  const seats = [];

  // Deterministic mock booked seats based on showtime
  const bookedSet = new Set(['C4', 'C5', 'D5', 'D6', 'E5', 'E6', 'F4', 'H1-H2']);
  const lockedSet = new Set(['B3', 'F7']); // Simulating seats locked by Redis

  rows.forEach((row) => {
    if (row === 'H') {
      // Row H is Couple seats (pairs of 2, 5 pairs = 10 seats)
      for (let c = 1; c <= cols; c += 2) {
        const id = `${row}${c}-${row}${c + 1}`;
        let status = 'available';
        if (bookedSet.has(id)) status = 'booked';
        else if (lockedSet.has(id)) status = 'locked';

        seats.push({
          id,
          row,
          number: `${c}-${c + 1}`,
          type: 'couple',
          status,
          label: `Đôi ${row}${c}-${row}${c + 1}`,
        });
      }
    } else {
      // Rows A-G: Single seats
      for (let c = 1; c <= cols; c++) {
        const id = `${row}${c}`;
        let type = 'standard';
        if (['D', 'E', 'F', 'G'].includes(row)) {
          type = 'vip';
        }

        let status = 'available';
        if (bookedSet.has(id)) status = 'booked';
        else if (lockedSet.has(id)) status = 'locked';

        seats.push({
          id,
          row,
          number: c,
          type,
          status,
          label: `${row}${c}`,
        });
      }
    }
  });

  return seats;
}
