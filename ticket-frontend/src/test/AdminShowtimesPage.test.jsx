import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AdminShowtimesPage } from '../pages/admin/AdminShowtimesPage'
import { getRooms, getSchedule } from '../services/catalogService'

vi.mock('../services/catalogService', () => ({
  cancelShowtime: vi.fn(),
  manageMovies: vi.fn().mockResolvedValue({ items: [] }),
  getRooms: vi.fn(),
  getSchedule: vi.fn()
}))

vi.mock('../components/admin/ShowtimeOptimizationPanel', () => ({
  ShowtimeOptimizationPanel: ({ onApplied }) => (
    <>
      <button type="button" onClick={() => onApplied([{ date: '2026-12-16' }, { date: '2026-12-14' }])}>
        Mock Apply UC17
      </button>
      <button type="button" onClick={() => onApplied([])}>
        Mock Reload Current Schedule
      </button>
    </>
  )
}))

describe('AdminShowtimesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getRooms.mockResolvedValue([{ id: 1, name: 'Phòng 1', format: '2D', status: 'ACTIVE' }])
    getSchedule.mockResolvedValue([])
  })

  it('orders shows by start time and marks a finish after midnight in Vietnam', async () => {
    getSchedule.mockImplementationOnce(async (date) => [
      {
        id: 2,
        roomId: 1,
        movieId: 2,
        movieTitle: 'Suất khuya',
        startTime: date + 'T16:00:00Z',
        endTime: date + 'T17:30:00Z',
        blockedUntil: date + 'T17:45:00Z',
        status: 'SCHEDULED'
      },
      {
        id: 1,
        roomId: 1,
        movieId: 1,
        movieTitle: 'Suất sáng',
        startTime: date + 'T02:00:00Z',
        endTime: date + 'T04:00:00Z',
        blockedUntil: date + 'T04:15:00Z',
        status: 'CANCELLED'
      }
    ])
    render(<AdminShowtimesPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Danh sách' }))
    const shows = await screen.findAllByRole('button', { name: /Suất (khuya|sáng)/ })
    expect(shows[0]).toHaveTextContent('Suất sáng')
    expect(shows[0]).toHaveTextContent('Đã hủy')
    expect(shows[1]).toHaveTextContent('00:30 hôm sau')
    fireEvent.click(shows[1])
    expect(screen.getByRole('dialog')).toHaveTextContent('00:45')
  })

  it('navigates to the earliest applied date after UC17 applies future showtimes', async () => {
    render(<AdminShowtimesPage />)
    await waitFor(() => expect(getSchedule).toHaveBeenCalled())

    fireEvent.click(screen.getByRole('tab', { name: 'Gợi ý AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mock Apply UC17' }))

    await waitFor(() => expect(getSchedule).toHaveBeenCalledWith('2026-12-14'))
  })

  it('reloads the current date when an apply callback has no target date', async () => {
    render(<AdminShowtimesPage />)
    await waitFor(() => expect(getSchedule).toHaveBeenCalled())
    const currentDate = getSchedule.mock.calls[0][0]
    const callsBeforeReload = getSchedule.mock.calls.length

    fireEvent.click(screen.getByRole('tab', { name: 'Gợi ý AI' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mock Reload Current Schedule' }))

    await waitFor(() => expect(getSchedule.mock.calls.length).toBeGreaterThan(callsBeforeReload))
    expect(getSchedule).toHaveBeenLastCalledWith(currentDate)
  })
})
