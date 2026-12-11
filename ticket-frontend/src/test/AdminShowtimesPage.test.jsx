import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AdminShowtimesPage } from '../pages/admin/AdminShowtimesPage'
import { getRooms, getSchedule } from '../services/catalogService'

vi.mock('../services/catalogService', () => ({
  cancelShowtime: vi.fn(),
  getRooms: vi.fn(),
  getSchedule: vi.fn()
}))

vi.mock('../components/admin/ShowtimeOptimizationPanel', () => ({
  ShowtimeOptimizationPanel: ({ onApplied }) => (
    <>
      <button
        type="button"
        onClick={() => onApplied([
          { date: '2026-12-16' },
          { date: '2026-12-14' }
        ])}
      >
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
    getRooms.mockResolvedValue([
      { id: 1, name: 'Phòng 1', format: '2D', status: 'ACTIVE' }
    ])
    getSchedule.mockResolvedValue([])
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
