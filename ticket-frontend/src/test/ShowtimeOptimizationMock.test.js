import { beforeEach, describe, expect, it } from 'vitest'
import {
  enforceMovieCap,
  mockApplySchedule,
  mockGetScheduleProposal,
  resetMockScheduleState
} from '../services/showtimeOptimizationMock'
import { shiftDate } from '../utils/schedule'
import { getCurrentWeekStart } from '../utils/showtimeOptimizationValidation'

function sameSlot(left, right) {
  return left.date === right.date
    && left.roomId === right.roomId
    && left.startTime === right.startTime
}

function futureWeekStart() {
  return shiftDate(getCurrentWeekStart(), 7)
}

function vietnamInstant(date, time) {
  return Date.parse(`${date}T${time}:00+07:00`)
}

describe('UC17 showtime optimization mock contract', () => {
  beforeEach(() => {
    resetMockScheduleState()
  })

  it('returns UC14 ScheduleItemDTO fields after apply', async () => {
    const proposal = await mockGetScheduleProposal(futureWeekStart())
    const proposedItem = proposal.items.find((item) => !item.locked)
    const [createdItem] = await mockApplySchedule([proposedItem])

    expect(createdItem).toEqual(expect.objectContaining({
      id: expect.any(Number),
      movieId: proposedItem.movieId,
      movieTitle: proposedItem.movieTitle,
      roomId: proposedItem.roomId,
      roomName: proposedItem.roomName,
      format: proposedItem.format,
      startTime: proposedItem.startAt,
      endTime: proposedItem.endAt,
      basePrice: proposedItem.basePrice,
      status: 'SCHEDULED'
    }))
    expect(createdItem.blockedUntil).toEqual(expect.any(String))
    expect(Date.parse(createdItem.blockedUntil) - Date.parse(createdItem.endTime)).toBe(15 * 60 * 1000)
    expect(createdItem).not.toHaveProperty('showtimeId')
    expect(createdItem).not.toHaveProperty('locked')
  })

  it('only proposes movies that match their room format', async () => {
    const proposal = await mockGetScheduleProposal(futureWeekStart())
    const movieFormats = {
      101: '2D',
      102: '3D',
      103: 'IMAX',
      104: '2D'
    }
    const roomFormats = {
      1: '2D',
      2: '3D',
      3: 'IMAX'
    }

    expect(proposal.items).toHaveLength(84)
    proposal.items.forEach((item) => {
      expect(movieFormats[item.movieId]).toBe(roomFormats[item.roomId])
      expect(item.format).toBe(movieFormats[item.movieId])
    })
  })

  it('enforces the actual-showtime cap while preserving locked items', () => {
    const result = enforceMovieCap([
      { movieId: 101, locked: true },
      { movieId: 101, locked: false },
      { movieId: 101, locked: false },
      { movieId: 104, locked: false }
    ], new Set([101, 104]))

    expect(result).toHaveLength(2)
    expect(result.filter((item) => item.movieId === 101)).toHaveLength(1)
    expect(result.filter((item) => item.movieId === 104)).toHaveLength(1)
    expect(result[0].locked).toBe(true)
  })

  it('applies the final-state cap even when only one movie remains', () => {
    const result = enforceMovieCap([
      { movieId: 101, locked: false },
      { movieId: 101, locked: false }
    ])

    expect(result).toHaveLength(1)
    expect(result[0].movieId).toBe(101)
  })

  it('proposal items stay inside the target week and respect the daily cap', async () => {
    const weekStart = futureWeekStart()
    const proposal = await mockGetScheduleProposal(weekStart)
    const dates = new Set(Array.from({ length: 7 }, (_, index) => shiftDate(weekStart, index)))
    const byDate = new Map()

    proposal.items.forEach((item) => {
      expect(dates.has(item.date)).toBe(true)
      expect(item.startTime >= '08:00').toBe(true)
      const dayItems = byDate.get(item.date) || []
      dayItems.push(item)
      byDate.set(item.date, dayItems)
    })

    byDate.forEach((dayItems) => {
      const cap = Math.max(1, Math.floor(dayItems.length * 0.5))
      const counts = new Map()
      dayItems.forEach((item) => counts.set(item.movieId, (counts.get(item.movieId) || 0) + 1))
      counts.forEach((count) => expect(count).toBeLessThanOrEqual(cap))
    })
  })

  it('rejects an Apply batch that exceeds the daily movie cap', async () => {
    const proposal = await mockGetScheduleProposal(futureWeekStart())
    const roomItems = proposal.items
      .filter((item) => item.date === shiftDate(proposal.weekStart, 1)
        && item.roomId === 1
        && !item.locked)
      .slice(0, 4)
    const invalidItems = roomItems.map((item, index) => ({
      ...item,
      movieId: index === 3 ? 104 : 101,
      movieTitle: index === 3 ? 'Đêm không ngủ' : 'Dải ngân hà cuối cùng',
      format: '2D'
    }))

    await expect(mockApplySchedule(invalidItems)).rejects.toMatchObject({
      status: 409
    })
  })

  it('rejects applying a movie to a room with an incompatible format', async () => {
    const proposal = await mockGetScheduleProposal(futureWeekStart())
    const proposedItem = proposal.items.find((item) => item.roomId === 2 && !item.locked)
    const invalidItem = {
      ...proposedItem,
      movieId: 101,
      movieTitle: 'Dải ngân hà cuối cùng',
      format: '3D'
    }

    await expect(mockApplySchedule([invalidItem])).rejects.toMatchObject({
      status: 400,
      message: 'Phim không tương thích với định dạng của phòng.'
    })
  })

  it('does not lock a proposal that has only been requested again', async () => {
    const weekStart = futureWeekStart()
    const firstProposal = await mockGetScheduleProposal(weekStart)
    const proposedItem = firstProposal.items.find((item) => !item.locked)
    const secondProposal = await mockGetScheduleProposal(weekStart)
    const sameItem = secondProposal.items.find((item) => sameSlot(item, proposedItem))

    expect(sameItem).toEqual(expect.objectContaining({
      showtimeId: null,
      locked: false
    }))
  })

  it('persists an applied showtime and locks it on the next proposal', async () => {
    const weekStart = futureWeekStart()
    const proposal = await mockGetScheduleProposal(weekStart)
    const proposedItem = proposal.items.find((item) => !item.locked)
    const [createdItem] = await mockApplySchedule([proposedItem])

    const reloadedProposal = await mockGetScheduleProposal(weekStart)
    const reloadedItem = reloadedProposal.items.find((item) => sameSlot(item, proposedItem))

    expect(reloadedItem).toEqual(expect.objectContaining({
      showtimeId: createdItem.id,
      locked: true
    }))
    expect(reloadedProposal.totalExpectedRevenue).toBe(
      proposal.totalExpectedRevenue - proposedItem.expectedRevenue
    )

    const [reappliedItem] = await mockApplySchedule([proposedItem])
    expect(reappliedItem.id).toBe(createdItem.id)
  })

  it('rejects a proposal for a past week', async () => {
    const pastWeekStart = shiftDate(getCurrentWeekStart(), -7)

    await expect(mockGetScheduleProposal(pastWeekStart)).rejects.toMatchObject({
      status: 400,
      message: 'Tuần bắt đầu không được trước tuần hiện tại.'
    })
  })

  it('skips started slots when proposing the current week', async () => {
    const weekStart = getCurrentWeekStart()
    const now = vietnamInstant(weekStart, '18:00')
    const proposal = await mockGetScheduleProposal(weekStart, now)
    const newItems = proposal.items.filter((item) => !item.locked)

    expect(proposal.items).toHaveLength(78)
    expect(newItems.every((item) => Date.parse(item.startAt) > now)).toBe(true)
    await expect(mockApplySchedule(newItems, now)).resolves.toHaveLength(newItems.length)
  })

  it('rejects applying a showtime that has already started', async () => {
    await expect(mockApplySchedule([{
      date: getCurrentWeekStart(),
      startTime: '10:00',
      startAt: new Date(Date.now() - 60 * 1000).toISOString(),
      roomId: 1
    }])).rejects.toMatchObject({
      status: 400,
      message: 'Không thể tạo suất chiếu trong quá khứ.'
    })
  })
})
