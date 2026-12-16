import { useCallback, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ShowtimeDetails } from '../../components/admin/ShowtimeDetails'
import { LocalDateField } from '../../components/admin/LocalDateField'
import { Plus, List, Columns3 } from 'lucide-react'
import { useSchedulePosters } from '../../hooks/useSchedulePosters'
import '../../styles/schedule-view.css'
import { ShowtimeFormModal } from '../../components/admin/ShowtimeFormModal'
import { ShowtimeOptimizationPanel } from '../../components/admin/ShowtimeOptimizationPanel'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { getRooms, getSchedule } from '../../services/catalogService'
import { formatTime, posterOf } from '../../utils/movie'
import {
  hourLabel,
  minutesFromTimelineStart,
  shiftDate,
  SHOWTIME_STATUS_LABELS,
  TIMELINE_END_HOUR,
  TIMELINE_MINUTES,
  TIMELINE_START_HOUR,
  todayVN
} from '../../utils/schedule'
import { ROOM_STATUS_LABELS } from '../../utils/room'
import '../../styles/admin.css'

const HOURS = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 },
  (_, i) => TIMELINE_START_HOUR + i
)

// Cancelled slots may overlap a newly booked slot. Place collisions on separate tracks.
function arrange(items, date) {
  const lanes = []
  return items
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .map((item) => {
      const start = minutesFromTimelineStart(item.startTime, date)
      const end = minutesFromTimelineStart(item.endTime, date)
      const lane = lanes.findIndex((until) => until <= start)
      const index = lane < 0 ? lanes.length : lane
      lanes[index] = end
      return { item, start, end, lane: index }
    })
}
export function AdminShowtimesPage() {
  const [toastMessage, showToast] = useToast()
  const [date, setDate] = useState(todayVN)
  const [activeTab, setActiveTab] = useState('schedule')
  const [agenda, setAgenda] = useState(false)
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState(null)

  const scheduleFetcher = useCallback(() => getSchedule(date), [date])
  const schedule = useQuery(scheduleFetcher)
  const roomsFetcher = useCallback(() => getRooms(), [])
  const roomsQuery = useQuery(roomsFetcher)

  const error = schedule.error || roomsQuery.error
  const loading = schedule.loading || roomsQuery.loading
  const rooms = Array.isArray(roomsQuery.data) ? roomsQuery.data : []
  const items = Array.isArray(schedule.data) ? schedule.data : []

  const posters = useSchedulePosters(items.length > 0)
  const duration = Math.max(
    TIMELINE_MINUTES,
    ...items.map((item) => minutesFromTimelineStart(item.blockedUntil, date))
  )
  const reload = () => {
    schedule.reload()
    roomsQuery.reload()
  }

  const changeDate = (value) => {
    if (value) setDate(value)
  }

  const handleOptimizationApplied = (appliedItems) => {
    const targetDate = Array.isArray(appliedItems)
      ? appliedItems
          .map((item) => item?.date)
          .filter(Boolean)
          .sort()[0]
      : null

    if (targetDate && targetDate !== date) setDate(targetDate)
    else schedule.reload()
  }

  const tabs = (
    <div className="admin-tabs" role="tablist" aria-label="Quản lý lịch chiếu">
      {[
        ['schedule', 'calendar', 'Lịch chiếu'],
        ['optimization', 'sparkles', 'Gợi ý AI']
      ].map(([key, icon, label]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={activeTab === key}
          className={`admin-tab-btn ${activeTab === key ? 'active' : ''}`}
          onClick={() => setActiveTab(key)}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Lịch chiếu</h1>
        </div>
        <button
          type="button"
          className="btn btn-gold btn-sm"
          onClick={() => setAdding(true)}
          disabled={rooms.length === 0}
        >
          <Plus size={17} />
          Thêm suất chiếu
        </button>
      </div>
      {tabs}

      <div hidden={activeTab !== 'optimization'}>
        <ShowtimeOptimizationPanel onApplied={handleOptimizationApplied} />
      </div>

      <div hidden={activeTab === 'optimization'}>
        <div className="day-tools">
          <button
            type="button"
            className="icon-btn"
            onClick={() => changeDate(shiftDate(date, -1))}
            aria-label="Ngày trước"
          >
            <Icon name="chevron-left" />
          </button>
          <LocalDateField
            type="date"
            className="date-input"
            value={date}
            onChange={(e) => changeDate(e.target.value)}
            aria-label="Chọn ngày"
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => changeDate(shiftDate(date, 1))}
            aria-label="Ngày sau"
          >
            <Icon name="chevron-right" />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate(todayVN())}>
            Hôm nay
          </button>
          <div className="studio-tabs">
            <button type="button" aria-pressed={!agenda} onClick={() => setAgenda(false)}>
              <Columns3 size={16} />
              Trục giờ
            </button>
            <button type="button" aria-pressed={agenda} onClick={() => setAgenda(true)}>
              <List size={16} />
              Danh sách
            </button>
          </div>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : (
          <section className={'studio-panel day-grid' + (agenda ? ' agenda' : '')} aria-busy={loading}>
            <div className="day-row hour-row">
              <b>Phòng</b>
              <div>
                {HOURS.filter((h) => h % 2 === 0).map((h) => (
                  <small key={h} style={{ left: (((h - TIMELINE_START_HOUR) * 60) / duration) * 100 + '%' }}>
                    {hourLabel(h)}
                  </small>
                ))}
              </div>
            </div>
            {loading ? (
              <p className="table-note">Đang tải...</p>
            ) : !rooms.length ? (
              <p className="table-note">Chưa có phòng chiếu nào.</p>
            ) : (
              rooms.map((room) => {
                const slots = arrange(
                  items.filter((item) => item.roomId === room.id),
                  date
                )
                const lanes = 1 + Math.max(0, ...slots.map((s) => s.lane))
                return (
                  <div className="day-row" key={room.id}>
                    <div className="day-label">
                      <b>{room.name}</b>
                      <small>
                        {room.format} ·{' '}
                        {room.status !== 'ACTIVE'
                          ? ROOM_STATUS_LABELS[room.status]
                          : room.totalSeats + ' ghế'}
                      </small>
                    </div>
                    <div
                      className="day-events"
                      style={{ '--lanes': lanes, '--step': (120 / duration) * 100 + '%' }}
                    >
                      {!slots.length && (
                        <p className="admin-muted">
                          {room.status === 'ACTIVE' ? 'Chưa có suất chiếu' : 'Đang bảo trì'}
                        </p>
                      )}
                      {slots.map(({ item, start, end, lane }) => {
                        const endLabel =
                          formatTime(item.endTime) +
                          (end >= (24 - TIMELINE_START_HOUR) * 60 ? ' hôm sau' : '')
                        return (
                          <button
                            type="button"
                            key={item.id}
                            className={'day-event tone-' + (item.movieId % 4) + ' ' + item.status}
                            style={{
                              '--start': (Math.max(start, 0) / duration) * 100 + '%',
                              '--length': ((end - start) / duration) * 100 + '%',
                              '--lane': lane
                            }}
                            onClick={() => setSelected(item)}
                            title={
                              item.movieTitle +
                              ' · ' +
                              formatTime(item.startTime) +
                              ' – ' +
                              endLabel +
                              ' · Dọn phòng đến ' +
                              formatTime(item.blockedUntil)
                            }
                          >
                            <img src={posterOf(posters.get(item.movieId))} alt="" />
                            <span>
                              <strong>
                                {formatTime(item.startTime)}
                                <span> – {endLabel}</span>
                              </strong>
                              <b>{item.movieTitle}</b>
                            </span>
                            <span className={'studio-state ' + item.status}>
                              {SHOWTIME_STATUS_LABELS[item.status] ?? item.status}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            )}
          </section>
        )}

        {!error && !loading && rooms.length > 0 && items.length === 0 && (
          <p className="admin-muted tl-empty">Chưa có suất chiếu nào trong ngày này.</p>
        )}

        {adding && (
          <ShowtimeFormModal
            date={date}
            rooms={rooms}
            onClose={() => setAdding(false)}
            onSaved={(savedDate) => {
              setAdding(false)
              showToast('Đã thêm suất chiếu.')
              if (savedDate !== date) setDate(savedDate)
              else schedule.reload()
            }}
          />
        )}

        {selected && (
          <ShowtimeDetails
            item={selected}
            onClose={() => setSelected(null)}
            onCancelled={(item) => {
              setSelected(null)
              showToast(`Đã hủy suất chiếu "${item.movieTitle}".`)
              schedule.reload()
            }}
          />
        )}
      </div>

      <Toast message={toastMessage} />
    </div>
  )
}
