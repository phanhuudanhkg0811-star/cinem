import { httpClient } from '../api/httpClient'

// Drops empty values so the query string only carries real filters.
function clean(params = {}) {
  const out = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  })
  return out
}

// ---- public ----
export const searchMovies = (params) => httpClient.get('/v1/movies', { params: clean(params) })
export const getMovie = (id) => httpClient.get(`/v1/movies/${id}`)
export const getRecommendedMovies = (limit = 4) =>
  httpClient.get('/v1/movies/recommended', { params: { limit } })
export const getGenres = () => httpClient.get('/v1/movies/genres')
export const getShowtimes = (movieId, date) =>
  httpClient.get('/v1/showtimes', { params: clean({ movieId, date }) })

// ---- staff ----
export const manageMovies = (params) => httpClient.get('/v1/movies/manage', { params: clean(params) })
export const createMovie = (body) => httpClient.post('/v1/movies', body)
export const updateMovie = (id, body, confirmDurationChange = false) =>
  httpClient.put(`/v1/movies/${id}`, body, { params: { confirmDurationChange } })
export const changeMovieStatus = (ids, status) => httpClient.patch('/v1/movies/status', { ids, status })
export const archiveMovie = (id) => httpClient.delete(`/v1/movies/${id}`)
export const createGenre = (name) => httpClient.post('/v1/movies/genres', { name })
export const renameGenre = (id, name) => httpClient.put(`/v1/movies/genres/${id}`, { name })
export const deleteGenre = (id) => httpClient.delete(`/v1/movies/genres/${id}`)

// ---- rooms and showtime scheduling (staff writes) ----
export const getRooms = () => httpClient.get('/v1/rooms')
export const getRoomMatrix = (id) => httpClient.get(`/v1/rooms/${id}/matrix`)
export const createRoom = (body) => httpClient.post('/v1/rooms', body)
export const updateRoom = (id, body) => httpClient.put(`/v1/rooms/${id}`, body)
export const saveRoomLayout = (id, seats) => httpClient.put(`/v1/rooms/${id}/layout`, { seats })
export const changeRoomStatus = (id, status) => httpClient.patch(`/v1/rooms/${id}/status`, { status })
export const getSchedule = (date) => httpClient.get('/v1/showtimes/schedule', { params: { date } })
export const createShowtime = (body) => httpClient.post('/v1/showtimes', body)
export const cancelShowtime = (id) => httpClient.patch(`/v1/showtimes/${id}/cancel`)
