import { beforeEach, describe, expect, it } from 'vitest'
import {
  mockApplySchedule,
  mockGetScheduleProposal,
  resetMockScheduleState
} from '../services/showtimeOptimizationMock'

function sameSlot(left, right) {
  return left.date === right.date
    && left.roomId === right.roomId
    && left.startTime === right.startTime
}

describe('UC17 showtime optimization mock contract', () => {
  beforeEach(() => {
    resetMockScheduleState()
  })

  it('returns UC14 ScheduleItemDTO fields after apply', async () => {
    const proposal = await mockGetScheduleProposal('2026-12-14')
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

  it('does not lock a proposal that has only been requested again', async () => {
    const firstProposal = await mockGetScheduleProposal('2026-12-14')
    const proposedItem = firstProposal.items.find((item) => !item.locked)
    const secondProposal = await mockGetScheduleProposal('2026-12-14')
    const sameItem = secondProposal.items.find((item) => sameSlot(item, proposedItem))

    expect(sameItem).toEqual(expect.objectContaining({
      showtimeId: null,
      locked: false
    }))
  })

  it('persists an applied showtime and locks it on the next proposal', async () => {
    const proposal = await mockGetScheduleProposal('2026-12-14')
    const proposedItem = proposal.items.find((item) => !item.locked)
    const [createdItem] = await mockApplySchedule([proposedItem])

    const reloadedProposal = await mockGetScheduleProposal('2026-12-14')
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
})
