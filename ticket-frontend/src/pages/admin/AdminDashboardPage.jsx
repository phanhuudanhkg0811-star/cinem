import { useCallback, useState } from 'react'
import { EmptyState, ErrorState } from '../../components/common/StateViews'
import { KpiCard } from '../../components/admin/dashboard/KpiCard'
import { RevenueChart } from '../../components/admin/dashboard/RevenueChart'
import { GenreShareChart } from '../../components/admin/dashboard/GenreShareChart'
import { TopMoviesList } from '../../components/admin/dashboard/TopMoviesList'
import { useQuery } from '../../hooks/useQuery'
import { getDashboard } from '../../services/analyticsService'
import { activeQuickRange, lastDays, QUICK_RANGES, rangeError } from '../../utils/dashboard'
import { formatLongDate, formatNumber, formatPercent, formatVnd } from '../../utils/format'
import '../../styles/admin.css'
import '../../styles/admin-operations-mobile.css'

function DashboardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Đang tải số liệu">
      <div className="kpi-grid">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="dash-skel kpi-skel" />
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="dash-skel chart-skel" />
        <div className="dash-skel chart-skel" />
      </div>
    </div>
  )
}

function DashboardView({ data }) {
  const { kpis } = data
  return (
    <>
      <div className="kpi-grid">
        <KpiCard
          hero
          label="Tổng doanh thu"
          value={formatVnd(kpis.totalRevenue)}
          hint={
            <>
              <span>Vé {formatVnd(kpis.ticketRevenue)}</span>
              <span>F&amp;B {formatVnd(kpis.fnbRevenue)}</span>
            </>
          }
        />
        <KpiCard label="Vé đã bán" value={formatNumber(kpis.ticketsSold)} hint="Theo ngày mua vé" />
        <KpiCard
          label="Tỷ lệ lấp đầy"
          value={formatPercent(kpis.occupancyRate)}
          meter={kpis.occupancyRate}
          hint="Trên các suất đã chiếu trong khoảng"
        />
        <KpiCard label="Đơn bắp nước" value={formatNumber(kpis.fnbOrders)} hint="Đơn F&B đã thanh toán" />
      </div>

      {kpis.totalRevenue === 0 && kpis.ticketsSold === 0 && kpis.fnbOrders === 0 ? (
        <EmptyState title="Chưa có doanh thu trong khoảng này">
          Không có vé hay đơn bắp nước nào được thanh toán. Hãy chọn khoảng ngày khác.
        </EmptyState>
      ) : (
        <>
          <div className="dashboard-grid">
            <RevenueChart days={data.revenueByDay} />
            <GenreShareChart genres={data.genreShare} />
          </div>
          <TopMoviesList movies={data.topMovies} />
        </>
      )}
    </>
  )
}

export function AdminDashboardPage() {
  const [range, setRange] = useState(() => lastDays(7))
  const invalid = rangeError(range)

  const fetcher = useCallback(() => getDashboard(range), [range])
  const { data, error, loading, reload } = useQuery(fetcher, { enabled: !invalid })

  // Keep the previous numbers on screen (dimmed) while a new range loads instead of flashing skeletons.
  const [shown, setShown] = useState(null)
  if (data && data !== shown) setShown(data)
  const view = data ?? (loading ? shown : null)

  const quick = activeQuickRange(range)
  const setField = (field) => (e) => setRange((prev) => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="admin-dashboard-page">
      <div className="admin-title-row">
        <div>
          <h1>Tổng quan</h1>
          <p className="admin-muted">
            Doanh thu và hiệu suất rạp từ {formatLongDate(range.from)} đến {formatLongDate(range.to)}.
          </p>
        </div>
      </div>

      <div className="admin-toolbar dashboard-range" role="group" aria-label="Khoảng thời gian">
        <label className="range-field">
          <span>Từ ngày</span>
          <input
            type="date"
            className="date-input"
            value={range.from}
            max={range.to || undefined}
            onChange={setField('from')}
          />
        </label>
        <label className="range-field">
          <span>Đến ngày</span>
          <input
            type="date"
            className="date-input"
            value={range.to}
            min={range.from || undefined}
            onChange={setField('to')}
          />
        </label>
        <div className="range-quick">
          {QUICK_RANGES.map((days) => (
            <button
              key={days}
              type="button"
              className={`btn btn-sm ${quick === days ? 'btn-gold' : 'btn-ghost'}`}
              aria-pressed={quick === days}
              onClick={() => setRange(lastDays(days))}
            >
              {days} ngày
            </button>
          ))}
        </div>
      </div>

      {invalid ? (
        <p className="form-banner" role="alert">
          {invalid}
        </p>
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : view ? (
        <div className={`dashboard ${loading ? 'is-refreshing' : ''}`} aria-busy={loading}>
          <DashboardView data={view} />
        </div>
      ) : (
        <DashboardSkeleton />
      )}
    </div>
  )
}
