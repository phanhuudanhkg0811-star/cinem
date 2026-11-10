import { useCallback, useMemo } from 'react'
import { Icon } from '../common/Icons'
import { CustomSelect } from '../common/CustomSelect'
import { searchMovies, getShowtimes } from '../../services/catalogService'
import { useQuery } from '../../hooks/useQuery'
import { CINEMAS } from '../../services/mockData'

export function QuickBooking({
  bookingState,
  onChangeMovie,
  onChangeDate,
  onSelectTime,
  onGoBooking
}) {
  const { movie, date, time, fmt, showtimeId } = bookingState
  const currentCinema = CINEMAS[0]

  // 1. Fetch real movies from DB (NOW_SHOWING with fallback)
  const fetchMovies = useCallback(async () => {
    try {
      const res = await searchMovies({ status: 'NOW_SHOWING', limit: 50 })
      const list = res?.items || []
      if (list.length > 0) return list
      const allRes = await searchMovies({ limit: 50 })
      return allRes?.items || []
    } catch (err) {
      console.warn('Lỗi tải danh sách phim:', err)
      return []
    }
  }, [])

  const { data: moviesData, loading: loadingMovies } = useQuery(fetchMovies)
  const movies = useMemo(() => moviesData || [], [moviesData])

  // 2. Generate next 7 days in local timezone
  const days = useMemo(() => {
    const list = []
    const now = new Date()
    for (let i = 0; i < 7; i++) {
      const d = new Date(now)
      d.setDate(d.getDate() + i)
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const iso = `${year}-${month}-${day}`
      const isToday = i === 0
      const isTomorrow = i === 1
      const weekdayStr = d.toLocaleDateString('vi-VN', { weekday: 'long' })
      const prefix = isToday ? 'Hôm nay' : isTomorrow ? 'Ngày mai' : weekdayStr
      const dateFormatted = `${day}-${month}`
      list.push({
        index: i,
        iso,
        label: `${prefix}, ${dateFormatted}`,
        sublabel: d.toLocaleDateString('vi-VN', { weekday: 'short' })
      })
    }
    return list
  }, [])

  // Options for Movie Dropdown
  const movieOptions = useMemo(() => {
    return movies.map((m) => ({
      value: m.id,
      label: m.title,
      sublabel: `${m.durationMinutes || m.duration || 120} phút • ${m.ageRating || m.age || 'P'}`
    }))
  }, [movies])

  // Options for Date Dropdown
  const dateOptions = useMemo(() => {
    return days.map((d) => ({
      value: d.index,
      label: d.label,
      sublabel: d.sublabel
    }))
  }, [days])

  // 3. Fetch real showtimes from DB whenever movie or date changes
  const selectedDay = date != null ? days[date] : null

  const fetchShowtimes = useCallback(async () => {
    if (!movie || !selectedDay?.iso) return []
    const data = await getShowtimes(movie, selectedDay.iso)
    return Array.isArray(data) ? data : []
  }, [movie, selectedDay])

  const { data: showtimesData, loading: loadingShowtimes } = useQuery(fetchShowtimes, {
    enabled: Boolean(movie && selectedDay?.iso)
  })
  const showtimes = useMemo(() => showtimesData || [], [showtimesData])

  // Process and format showtimes with available seats from DB
  const formattedShowtimes = useMemo(() => {
    return showtimes.map((s) => {
      let timeStr = '00:00'
      try {
        const d = new Date(s.startTime)
        timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
      } catch {
        // fallback
      }

      const available = s.availableSeats != null ? s.availableSeats : (s.totalSeats || 40)
      const formatStr = s.format || '2D'

      return {
        id: s.id,
        showtime: s,
        timeStr,
        formatStr,
        roomName: s.roomName || 'Phòng chiếu',
        availableSeats: available,
        isSoldOut: available <= 0
      }
    })
  }, [showtimes])

  const selectedMovie = movies.find((x) => x.id === movie)
  const selectedShowtime = formattedShowtimes.find((x) => x.id === showtimeId)

  return (
    <section className="qb" id="dat-ve" aria-labelledby="qbTitle">
      <div className="wrap">
        <div className="ticket">
          <div className="ticket-main">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 20
              }}
            >
              <h2 id="qbTitle" style={{ margin: 0 }}>Đặt vé nhanh</h2>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: 99,
                  background: 'rgba(229, 169, 60, 0.1)',
                  border: '1px solid rgba(229, 169, 60, 0.3)',
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--gold)'
                }}
              >
                <Icon name="pin" style={{ width: 14, height: 14 }} />
                <span>Rạp {currentCinema.name} &bull; {currentCinema.addr}</span>
              </div>
            </div>

            <div className="qb-steps" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {/* 1. Phim */}
              <div className={`qb-field ${movie ? 'done' : ''}`} data-step="movie">
                <label htmlFor="qbMovie">
                  <b>1</b>Phim
                </label>
                <CustomSelect
                  id="qbMovie"
                  value={movie}
                  onChange={(val) => onChangeMovie(val ? +val : null)}
                  placeholder={loadingMovies ? 'Đang tải phim...' : 'Chọn phim'}
                  options={movieOptions}
                  showSublabelInTrigger={false}
                />
              </div>

              {/* 2. Ngày */}
              <div className={`qb-field ${date != null ? 'done' : ''}`} data-step="date">
                <label htmlFor="qbDate">
                  <b>2</b>Ngày
                </label>
                <CustomSelect
                  id="qbDate"
                  disabled={!movie}
                  value={date}
                  onChange={(val) => onChangeDate(val === '' || val == null ? null : +val)}
                  placeholder="Chọn ngày"
                  options={dateOptions}
                  showSublabelInTrigger={false}
                />
              </div>

              {/* 3. Suất chiếu label */}
              <div className={`qb-field ${time ? 'done' : ''}`} data-step="time">
                <label>
                  <b>3</b>Suất chiếu
                </label>
                <div className="stub-line" id="qbTimeLabel">
                  {time ? time : 'Chọn ở bên dưới'}
                </div>
              </div>
            </div>

            {/* Suất chiếu chips */}
            <div className="qb-times" id="qbTimes" role="group" aria-label="Suất chiếu">
              {!(movie && date != null) ? (
                <span className="hint">Chọn phim và ngày để xem các suất còn ghế.</span>
              ) : loadingShowtimes ? (
                <span className="hint" style={{ color: 'var(--gold)' }}>
                  <Icon name="clock" style={{ display: 'inline', width: 14, height: 14, marginRight: 6, verticalAlign: 'middle', animation: 'spin 2s linear infinite' }} />
                  Đang tải suất chiếu từ hệ thống...
                </span>
              ) : formattedShowtimes.length === 0 ? (
                <span className="hint">Ngày này hiện không có suất chiếu khả dụng cho phim đã chọn.</span>
              ) : (
                formattedShowtimes.map((s) => {
                  const isSelected = showtimeId === s.id || (time === s.timeStr && !showtimeId)
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className="time-chip"
                      disabled={s.isSoldOut}
                      aria-pressed={isSelected}
                      onClick={() => onSelectTime(s.timeStr, s.formatStr, s.roomName, s.id)}
                    >
                      <strong>{s.timeStr}</strong>
                      <small>
                        {s.formatStr}, {s.isSoldOut ? 'Hết vé' : `còn ${s.availableSeats} ghế`}
                      </small>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          <aside className="ticket-stub" aria-live="polite">
            <div id="stub">
              {selectedMovie ? (
                <>
                  <div className="stub-movie">{selectedMovie.title}</div>
                  <div className="stub-line" style={{ marginTop: 10 }}>
                    {selectedShowtime?.roomName ? `Rạp Cinem &bull; ${selectedShowtime.roomName}` : currentCinema.name}
                  </div>
                  <div className="stub-line">
                    {selectedDay
                      ? selectedDay.label
                      : 'Chưa chọn ngày'}
                    {time ? `, suất ${time} (${fmt || '2D'})` : ''}
                  </div>
                </>
              ) : (
                <p className="stub-empty">Vé của bạn sẽ hiện ở đây khi chọn xong.</p>
              )}
            </div>

            <button
              type="button"
              className="btn btn-gold"
              id="qbGo"
              disabled={!time || !showtimeId}
              onClick={onGoBooking}
            >
              <Icon name="ticket" />
              <span>Chọn ghế</span>
            </button>
          </aside>
        </div>
      </div>
    </section>
  )
}
