import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SeatLayoutEditor } from '../components/admin/SeatLayoutEditor'
import { buildGrid } from '../utils/room'

function Editor() {
  const [seats, setSeats] = useState(() => buildGrid(2, 2))
  const paint = (seat, seatType) =>
    setSeats((prev) => prev.map((s) => (s.seatCode === seat.seatCode ? { ...s, seatType } : s)))
  return <SeatLayoutEditor seats={seats} onPaint={paint} />
}
const button = (name) => screen.getByRole('button', { name })
describe('SeatLayoutEditor', () => {
  it('applies a row change and restores the individual seat types in one undo', () => {
    render(<Editor />)
    fireEvent.click(button('A01: Thường'))
    fireEvent.click(button('Khóa'))
    fireEvent.click(button('Đổi cả hàng A'))
    expect(button('A01: Khóa')).toBeInTheDocument()
    expect(button('A02: Khóa')).toBeInTheDocument()
    fireEvent.click(button('Hoàn tác'))
    expect(button('A01: VIP')).toBeInTheDocument()
    expect(button('A02: Thường')).toBeInTheDocument()
  })
  it('does not paint when a touch is cancelled by scrolling', () => {
    render(<Editor />)
    const first = button('A01: Thường')
    fireEvent.pointerDown(first, { pointerType: 'touch', pointerId: 1 })
    fireEvent.pointerCancel(first, { pointerType: 'touch', pointerId: 1 })
    expect(button('Hoàn tác')).toBeDisabled()
    fireEvent.click(first)
    expect(button('A01: VIP')).toBeInTheDocument()
  })
})
