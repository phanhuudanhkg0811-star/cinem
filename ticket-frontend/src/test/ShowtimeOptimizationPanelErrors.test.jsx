import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ShowtimeOptimizationPanel } from '../components/admin/ShowtimeOptimizationPanel'
import {
  applySchedule,
  getHeatmap,
  getModelInfo,
  getScheduleProposal
} from '../services/showtimeOptimizationService'
import { getCurrentWeekStart } from '../utils/showtimeOptimizationValidation'

vi.mock('../services/showtimeOptimizationService', () => ({
  MAX_APPLY_ITEMS: 200,
  applySchedule: vi.fn(),
  getHeatmap: vi.fn(),
  getModelInfo: vi.fn(),
  getScheduleProposal: vi.fn()
}))

const proposalWeekStart = getCurrentWeekStart()

const proposal = {
  weekStart: proposalWeekStart,
  modelVersion: 'model-v1',
  items: [{
    showtimeId: null,
    movieId: 1,
    movieTitle: 'Movie 1',
    roomId: 1,
    roomName: 'Room 1',
    format: '2D',
    date: proposalWeekStart,
    startTime: '18:30',
    basePrice: 90000,
    predictedOccupancy: 0.82,
    expectedRevenue: 8856000,
    topFactors: [],
    locked: false
  }],
  totalExpectedRevenue: 8856000,
  baselineExpectedRevenue: 8000000,
  upliftPercent: 11,
  warnings: [],
  explanation: null
}

describe('ShowtimeOptimizationPanel backend error handling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getModelInfo.mockResolvedValue({ ready: true, version: 'model-v1' })
    getHeatmap.mockResolvedValue({ cells: [] })
    getScheduleProposal.mockResolvedValue(proposal)
    applySchedule.mockResolvedValue([])
  })

  it('shows a backend 400 validation error after Apply', async () => {
    applySchedule.mockRejectedValueOnce(Object.assign(new Error('Showtime violates UC14 rules.'), { status: 400 }))
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: /T.*đề xuất/i }))
    await screen.findByText('Lịch đề xuất')

    fireEvent.click(screen.getByRole('button', { name: /Áp dụng đề xuất/i }))
    fireEvent.click(screen.getByRole('button', { name: /Áp dụng lịch/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Showtime violates UC14 rules.')
  })

  it('shows the forecast unavailable message for a 503 proposal error', async () => {
    getScheduleProposal.mockRejectedValueOnce(Object.assign(new Error('forecast down'), { status: 503 }))
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: /T.*đề xuất/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('uc17-forecast')
  })
})
