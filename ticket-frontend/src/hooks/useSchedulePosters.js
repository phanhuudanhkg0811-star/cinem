import { useQuery } from './useQuery'
import { manageMovies } from '../services/catalogService'

// ScheduleItemDTO has only movieId. Decorate the schedule in one request.
// Older titles outside the page keep the regular poster fallback.
const loadPosters = () => manageMovies({ page: 1, limit: 50 })
export function useSchedulePosters(enabled) {
  const { data } = useQuery(loadPosters, { enabled })
  return new Map((data?.items ?? []).map((movie) => [movie.id, movie]))
}
