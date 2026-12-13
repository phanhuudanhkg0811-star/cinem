import { beforeEach, describe, expect, it, vi } from 'vitest'

const { httpClient } = vi.hoisted(() => ({
  httpClient: {
    get: vi.fn(),
    post: vi.fn()
  }
}))

vi.mock('../api/httpClient', () => ({ httpClient }))

import {
  applySchedule,
  getHeatmap,
  getModelInfo,
  getScheduleProposal
} from '../services/showtimeOptimizationService'

const BASE_PATH = '/v1/admin/ai/schedule-optimization'

describe('UC17 real API service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads model, heatmap and proposal through backend endpoints', async () => {
    httpClient.get
      .mockResolvedValueOnce({ ready: true, version: 'model-v1' })
      .mockResolvedValueOnce({ cells: [] })
    httpClient.post.mockResolvedValueOnce({ weekStart: '2027-01-04', items: [] })

    await expect(getModelInfo()).resolves.toEqual({ ready: true, version: 'model-v1' })
    await expect(getHeatmap(28)).resolves.toEqual({ cells: [] })
    await expect(getScheduleProposal('2027-01-04')).resolves.toEqual({
      weekStart: '2027-01-04',
      items: []
    })

    expect(httpClient.get).toHaveBeenNthCalledWith(
      1,
      `${BASE_PATH}/model`,
      { timeout: 30000 }
    )
    expect(httpClient.get).toHaveBeenNthCalledWith(
      2,
      `${BASE_PATH}/heatmap`,
      { params: { days: 28 }, timeout: 30000 }
    )
    expect(httpClient.post).toHaveBeenCalledWith(
      `${BASE_PATH}/propose`,
      { weekStart: '2027-01-04' },
      { timeout: 30000 }
    )
  })

  it('maps selected proposal items to the UC17 Apply request contract', async () => {
    httpClient.post.mockResolvedValueOnce({ data: [{ id: 7001 }] })

    const item = {
      movieId: 10,
      roomId: 2,
      date: '2027-01-04',
      startTime: '18:30:45',
      basePrice: 110000,
      movieTitle: 'Movie 10',
      locked: false
    }

    await expect(applySchedule([item])).resolves.toEqual({ data: [{ id: 7001 }] })
    expect(httpClient.post).toHaveBeenCalledWith(
      `${BASE_PATH}/apply`,
      {
        items: [{
          movieId: 10,
          roomId: 2,
          date: '2027-01-04',
          startTime: '18:30',
          basePrice: 110000
        }]
      },
      { timeout: 30000 }
    )
  })

  it.each([400, 409, 503])('propagates backend %s errors to the panel layer', async (status) => {
    const error = Object.assign(new Error(`backend-${status}`), { status })
    httpClient.post.mockRejectedValueOnce(error)

    await expect(getScheduleProposal('2027-01-04')).rejects.toBe(error)
  })
})
