import { Icon } from '../common/Icons'
import { CustomSelect } from '../common/CustomSelect'
import { CINEMAS, MOVIES, ROOMS, TODAY, fmtDate } from '../../services/mockData'

export function QuickBooking({
  bookingState,
  onChangeMovie,
  onChangeDate,
  onSelectTime,
  onGoBooking
}) {
  const { movie, date, time, fmt } = bookingState
  const currentCinema = CINEMAS[0]
  const nowShowing = MOVIES.filter((m) => m.status === 'NOW_SHOWING')

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(TODAY)
    d.setDate(d.getDate() + i)
    return d
  })

  const movieOptions = nowShowing.map((m) => ({
    value: m.id,
    label: m.title,
    sublabel: `${m.duration} phút • ${m.age}`
  }))

  const dateOptions = days.map((d, i) => {
    const isToday = i === 0
    const isTomorrow = i === 1
    const prefix = isToday ? 'Hôm nay' : isTomorrow ? 'Ngày mai' : fmtDate(d, { weekday: 'long' })
    const dateFormatted = fmtDate(d, { day: '2-digit', month: '2-digit' })
    return {
      value: i,
      label: `${prefix}, ${dateFormatted}`,
      sublabel: fmtDate(d, { weekday: 'short' })
    }
  })

  const getShowtimes = (cId, mId, dIdx) => {
    if (!mId || dIdx == null) return []
    const seed = (cId || 1) * 31 + mId * 17 + dIdx * 7
    const base = [9, 11, 13.5, 15.5, 18, 19.5, 21, 22.5]
    const mv = MOVIES.find((x) => x.id === mId)

    return base
      .filter((_, i) => (seed + i * 5) % 3 !== 0)
      .map((h, i) => {
        const room = ROOMS[(seed + i) % ROOMS.length]
        const roomFmt = mv && mv.formats.includes(room.type) ? room.type : '2D'
        const left = 4 + ((seed * (i + 3)) % 36)
        return {
          t: `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`,
          fmt: roomFmt,
          room: room.name,
          left
        }
      })
  }

  const availableShowtimes = getShowtimes(currentCinema.id, movie, date)
  const selectedMovie = MOVIES.find((x) => x.id === movie)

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
                  placeholder="Chọn phim"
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
              ) : availableShowtimes.length === 0 ? (
                <span className="hint">Hôm nay không còn suất chiếu phù hợp cho phim này.</span>
              ) : (
                availableShowtimes.map((s) => (
                  <button
                    key={s.t}
                    type="button"
                    className="time-chip"
                    aria-pressed={time === s.t}
                    onClick={() => onSelectTime(s.t, s.fmt, s.room)}
                  >
                    <strong>{s.t}</strong>
                    <small>
                      {s.fmt}, còn {s.left} ghế
                    </small>
                  </button>
                ))
              )}
            </div>
          </div>

          <aside className="ticket-stub" aria-live="polite">
            <div id="stub">
              {selectedMovie ? (
                <>
                  <div className="stub-movie">{selectedMovie.title}</div>
                  <div className="stub-line" style={{ marginTop: 10 }}>
                    {currentCinema.name}
                  </div>
                  <div className="stub-line">
                    {date != null
                      ? fmtDate(days[date], { weekday: 'long', day: '2-digit', month: '2-digit' })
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
              disabled={!time}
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
