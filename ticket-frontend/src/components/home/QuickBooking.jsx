import { Icon } from '../common/Icons'
import { CINEMAS, MOVIES, ROOMS, TODAY, fmtDate } from '../../services/mockData'

export function QuickBooking({
  bookingState,
  onChangeCinema,
  onChangeMovie,
  onChangeDate,
  onSelectTime,
  onGoBooking
}) {
  const { cinema, movie, date, time, fmt } = bookingState
  const nowShowing = MOVIES.filter((m) => m.status === 'NOW_SHOWING')

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(TODAY)
    d.setDate(d.getDate() + i)
    return d
  })

  const getShowtimes = (cId, mId, dIdx) => {
    if (!cId || !mId || dIdx == null) return []
    const seed = cId * 31 + mId * 17 + dIdx * 7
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

  const availableShowtimes = getShowtimes(cinema, movie, date)
  const selectedMovie = MOVIES.find((x) => x.id === movie)
  const selectedCinema = CINEMAS.find((x) => x.id === cinema)

  return (
    <section className="qb" id="dat-ve" aria-labelledby="qbTitle">
      <div className="wrap">
        <div className="ticket">
          <div className="ticket-main">
            <h2 id="qbTitle">Đặt vé nhanh</h2>

            <div className="qb-steps">
              {/* 1. Rạp */}
              <div className={`qb-field ${cinema ? 'done' : ''}`} data-step="cinema">
                <label htmlFor="qbCinema">
                  <b>1</b>Rạp
                </label>
                <select
                  id="qbCinema"
                  value={cinema || ''}
                  onChange={(e) => onChangeCinema(+e.target.value || null)}
                >
                  <option value="">Chọn rạp</option>
                  {CINEMAS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Phim */}
              <div className={`qb-field ${movie ? 'done' : ''}`} data-step="movie">
                <label htmlFor="qbMovie">
                  <b>2</b>Phim
                </label>
                <select
                  id="qbMovie"
                  disabled={!cinema}
                  value={movie || ''}
                  onChange={(e) => onChangeMovie(+e.target.value || null)}
                >
                  <option value="">Chọn phim</option>
                  {nowShowing.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Ngày */}
              <div className={`qb-field ${date != null ? 'done' : ''}`} data-step="date">
                <label htmlFor="qbDate">
                  <b>3</b>Ngày
                </label>
                <select
                  id="qbDate"
                  disabled={!movie}
                  value={date != null ? date : ''}
                  onChange={(e) => onChangeDate(e.target.value === '' ? null : +e.target.value)}
                >
                  <option value="">Chọn ngày</option>
                  {days.map((d, i) => (
                    <option key={i} value={i}>
                      {i === 0 ? 'Hôm nay, ' : i === 1 ? 'Ngày mai, ' : ''}
                      {fmtDate(d, { weekday: 'short', day: '2-digit', month: '2-digit' })}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Suất chiếu label */}
              <div className={`qb-field ${time ? 'done' : ''}`} data-step="time">
                <label>
                  <b>4</b>Suất chiếu
                </label>
                <div className="stub-line" id="qbTimeLabel">
                  {time ? time : 'Chọn ở bên dưới'}
                </div>
              </div>
            </div>

            {/* Suất chiếu chips */}
            <div className="qb-times" id="qbTimes" role="group" aria-label="Suất chiếu">
              {!(cinema && movie && date != null) ? (
                <span className="hint">Chọn rạp, phim và ngày để xem các suất còn ghế.</span>
              ) : availableShowtimes.length === 0 ? (
                <span className="hint">Hôm nay không còn suất chiếu phù hợp tại rạp này.</span>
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
                    {selectedCinema ? selectedCinema.name : ''}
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

