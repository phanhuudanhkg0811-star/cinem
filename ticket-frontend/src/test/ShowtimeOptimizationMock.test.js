import { describe, expect, it } from 'vitest'
import { mockApplySchedule, mockGetScheduleProposal } from '../services/showtimeOptimizationMock'

describe('UC17 showtime optimization mock contract', () => {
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
})
