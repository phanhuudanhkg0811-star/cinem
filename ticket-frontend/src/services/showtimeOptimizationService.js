import { httpClient } from '../api/httpClient'
import {
  mockApplySchedule,
  mockGetHeatmap,
  mockGetModelInfo,
  mockGetScheduleProposal
} from './showtimeOptimizationMock'

const BASE_PATH = '/v1/admin/ai/schedule-optimization'
const MOCK_ENABLED = import.meta.env.VITE_MOCK_UC17 === 'true'
// The backend waits up to 20s for uc17-forecast before answering 503; give it time to reply.
const FORECAST_TIMEOUT_MS = 30000
export const MAX_APPLY_ITEMS = 200

function toApplyItem(item) {
  return {
    movieId: item.movieId,
    roomId: item.roomId,
    date: item.date,
    startTime: String(item.startTime).slice(0, 5),
    basePrice: item.basePrice
  }
}

export function getScheduleProposal(weekStart) {
  if (MOCK_ENABLED) return mockGetScheduleProposal(weekStart)
  return httpClient.post(`${BASE_PATH}/propose`, { weekStart }, { timeout: FORECAST_TIMEOUT_MS })
}

export function applySchedule(items) {
  if (MOCK_ENABLED) return mockApplySchedule(items)
  return httpClient.post(`${BASE_PATH}/apply`, { items: items.map(toApplyItem) }, { timeout: FORECAST_TIMEOUT_MS })
}

export function getHeatmap(days = 28) {
  if (MOCK_ENABLED) return mockGetHeatmap(days)
  return httpClient.get(`${BASE_PATH}/heatmap`, { params: { days }, timeout: FORECAST_TIMEOUT_MS })
}

export function getModelInfo() {
  if (MOCK_ENABLED) return mockGetModelInfo()
  return httpClient.get(`${BASE_PATH}/model`, { timeout: FORECAST_TIMEOUT_MS })
}

export const isShowtimeOptimizationMockEnabled = MOCK_ENABLED
