import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ShowtimeOptimizationPanel } from '../components/admin/ShowtimeOptimizationPanel'
import {
  applySchedule,
  getHeatmap,
  getModelInfo,
  getScheduleProposal
} from '../services/showtimeOptimizationService'
import { shiftDate } from '../utils/schedule'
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
  modelVersion: '2026-12-08',
  items: [
    {
      showtimeId: 10,
      movieId: 1,
      movieTitle: 'Suất đã có',
      roomId: 1,
      roomName: 'Phòng 1',
      format: '2D',
      date: proposalWeekStart,
      startTime: '10:00',
      basePrice: 90000,
      predictedOccupancy: 0.42,
      expectedRevenue: 4536000,
      topFactors: [],
      locked: true
    },
    {
      showtimeId: null,
      movieId: 2,
      movieTitle: 'Suất đề xuất',
      roomId: 1,
      roomName: 'Phòng 1',
      format: '2D',
      date: proposalWeekStart,
      startTime: '18:30',
      basePrice: 90000,
      predictedOccupancy: 0.82,
      expectedRevenue: 8856000,
      topFactors: [{ label: 'Cuối tuần × 18:30', contribution: 0.12 }],
      locked: false
    }
  ],
  totalExpectedRevenue: 8856000,
  baselineExpectedRevenue: 8000000,
  upliftPercent: 11.0,
  warnings: [],
  explanation: 'Ưu tiên suất buổi tối.'
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((promiseResolve, promiseReject) => {
    resolve = promiseResolve
    reject = promiseReject
  })
  return { promise, resolve, reject }
}

describe('ShowtimeOptimizationPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    getModelInfo.mockResolvedValue({ ready: true, version: '2026-12-08', maeTest: 0.05, maeBaseline: 0.1 })
    getHeatmap.mockResolvedValue({ cells: [] })
    getScheduleProposal.mockResolvedValue(proposal)
    applySchedule.mockResolvedValue([])
  })

  it('loads a proposal and keeps locked showtimes out of the selection', async () => {
    render(<ShowtimeOptimizationPanel />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))

    expect(await screen.findByText('Lịch đề xuất')).toBeInTheDocument()
    expect(screen.getByText('Doanh thu kỳ vọng')).toBeInTheDocument()
    expect(screen.getByText('Suất đã có')).toBeInTheDocument()
    expect(screen.getByText('Suất đề xuất')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Chọn Suất đề xuất/ })).toBeChecked()
    expect(screen.queryByRole('checkbox', { name: /Chọn Suất đã có/ })).not.toBeInTheDocument()
  })

  it('restores a proposal after remounting the panel', async () => {
    const firstRender = render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(screen.getAllByRole('heading').length).toBeGreaterThan(1))
    firstRender.unmount()

    render(<ShowtimeOptimizationPanel />)

    await waitFor(() => expect(screen.getAllByRole('heading').length).toBeGreaterThan(1))
    expect(getScheduleProposal).toHaveBeenCalledTimes(1)
  })

  it('rejects a proposal response for a different week', async () => {
    getScheduleProposal.mockResolvedValueOnce({
      ...proposal,
      weekStart: shiftDate(proposal.weekStart, 7),
      items: proposal.items.map((item) => ({ ...item, date: shiftDate(proposal.weekStart, 7) }))
    })
    render(<ShowtimeOptimizationPanel />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Đề xuất trả về không đúng tuần đã chọn')
    expect(screen.queryByText('Lịch đề xuất')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Áp dụng đề xuất' })).not.toBeInTheDocument()
  })

  it('confirms and applies only selected new showtimes', async () => {
    const onApplied = vi.fn()
    render(<ShowtimeOptimizationPanel onApplied={onApplied} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')

    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng đề xuất' }))
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng lịch' }))

    await waitFor(() => expect(applySchedule).toHaveBeenCalledWith([proposal.items[1]]))
    expect(await screen.findByText(/Đã áp dụng 1 suất chiếu/)).toBeInTheDocument()
    expect(onApplied).toHaveBeenCalledWith([proposal.items[1]])
  })

  it('re-proposes after applying so created showtimes come back locked', async () => {
    const appliedProposal = {
      ...proposal,
      items: proposal.items.map((item) => ({ ...item, showtimeId: item.showtimeId ?? 11, locked: true }))
    }
    getScheduleProposal.mockResolvedValueOnce(proposal).mockResolvedValueOnce(appliedProposal)
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')

    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng đề xuất' }))
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng lịch' }))

    expect(await screen.findByText(/Đã áp dụng 1 suất chiếu/)).toBeInTheDocument()
    expect(getScheduleProposal).toHaveBeenLastCalledWith(proposal.weekStart)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Áp dụng đề xuất' })).toBeDisabled()
  })

  it('drops the proposal when another week is picked', async () => {
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')

    fireEvent.change(screen.getByLabelText('Tuần bắt đầu (thứ Hai)'), { target: { value: shiftDate(proposal.weekStart, 7) } })

    expect(screen.queryByText('Lịch đề xuất')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Áp dụng đề xuất' })).not.toBeInTheDocument()
  })

  it('rejects a past week before requesting a proposal', async () => {
    render(<ShowtimeOptimizationPanel />)
    const weekInput = screen.getByLabelText('Tuần bắt đầu (thứ Hai)')
    fireEvent.change(weekInput, { target: { value: shiftDate(weekInput.min, -14) } })
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))

    expect(await screen.findByText('Tuần bắt đầu không được trước tuần hiện tại.')).toBeInTheDocument()
    expect(getScheduleProposal).not.toHaveBeenCalled()
  })

  it('ignores an in-flight proposal response after changing weeks', async () => {
    const pendingProposal = deferred()
    getScheduleProposal.mockReturnValueOnce(pendingProposal.promise)
    render(<ShowtimeOptimizationPanel />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    fireEvent.change(screen.getByLabelText('Tuần bắt đầu (thứ Hai)'), { target: { value: shiftDate(proposal.weekStart, 7) } })
    pendingProposal.resolve(proposal)

    await waitFor(() => expect(screen.queryByText('Lịch đề xuất')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Tuần bắt đầu (thứ Hai)')).toHaveValue(shiftDate(proposal.weekStart, 7))
  })

  it('locks the week while applying a proposal', async () => {
    const pendingApply = deferred()
    applySchedule.mockReturnValueOnce(pendingApply.promise)
    render(<ShowtimeOptimizationPanel />)

    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng đề xuất' }))
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng lịch' }))

    expect(screen.getByLabelText('Tuần bắt đầu (thứ Hai)')).toBeDisabled()
    pendingApply.resolve([])
    await waitFor(() => expect(screen.getByLabelText('Tuần bắt đầu (thứ Hai)')).not.toBeDisabled())
  })

  it('shows factor contributions in percentage points', async () => {
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')

    expect(screen.getByText('+12.0 điểm %')).toBeInTheDocument()
  })

  it('keeps the backend conflict message visible', async () => {
    applySchedule.mockRejectedValueOnce(Object.assign(new Error('Phòng 1 đã có suất lúc 18:30'), { status: 409 }))
    render(<ShowtimeOptimizationPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo đề xuất' }))
    await screen.findByText('Lịch đề xuất')

    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng đề xuất' }))
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng lịch' }))

    expect(await screen.findByText(/Không thể áp dụng vì bị trùng lịch/)).toBeInTheDocument()
    expect(screen.getByText(/Phòng 1 đã có suất lúc 18:30/)).toBeInTheDocument()
  })
})
