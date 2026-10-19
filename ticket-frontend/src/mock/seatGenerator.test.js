import { test, describe } from 'node:test';
import assert from 'node:assert';
import { generateSeatMap } from './seatGenerator.js';

describe('Seat Map Generator Tests', () => {
  test('generates valid cinema seat layout with correct row counts', () => {
    const seats = generateSeatMap('st-101');
    assert.ok(Array.isArray(seats));
    assert.strictEqual(seats.length, 75); // 70 single seats (A-G) + 5 couple pairs (H)
  });

  test('correctly categorizes standard, VIP and couple seats', () => {
    const seats = generateSeatMap('st-101');
    const standardSeats = seats.filter((s) => s.type === 'standard');
    const vipSeats = seats.filter((s) => s.type === 'vip');
    const coupleSeats = seats.filter((s) => s.type === 'couple');

    assert.strictEqual(standardSeats.length, 30); // Rows A, B, C (3 x 10)
    assert.strictEqual(vipSeats.length, 40); // Rows D, E, F, G (4 x 10)
    assert.strictEqual(coupleSeats.length, 5); // Row H (5 pairs)
  });

  test('marks pre-booked and locked seats accurately', () => {
    const seats = generateSeatMap('st-101');
    const bookedD5 = seats.find((s) => s.id === 'D5');
    const lockedB3 = seats.find((s) => s.id === 'B3');
    const availableA1 = seats.find((s) => s.id === 'A1');

    assert.strictEqual(bookedD5?.status, 'booked');
    assert.strictEqual(lockedB3?.status, 'locked');
    assert.strictEqual(availableA1?.status, 'available');
  });
});
