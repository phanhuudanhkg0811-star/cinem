import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatCompact, formatLongDate, formatShortDate, formatVnd } from '../../../utils/format'
import { niceTicks } from '../../../utils/dashboard'

// Ticket revenue sits on the baseline, F&B stacks on top of it.
const SERIES = [
  { key: 'ticketRevenue', label: 'Vé', color: 'var(--viz-ticket)' },
  { key: 'fnbRevenue', label: 'Bắp nước (F&B)', color: 'var(--viz-fnb)' }
]

const AXIS_TICK = { fill: 'var(--muted)', fontSize: 12 }

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const day = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{formatLongDate(label)}</p>
      <ul>
        {[...SERIES].reverse().map((s) => (
          <li key={s.key}>
            <span className="key-line" style={{ background: s.color }} aria-hidden="true" />
            <strong>{formatVnd(day[s.key])}</strong>
            <span>{s.label}</span>
          </li>
        ))}
        <li className="chart-tooltip-total">
          <strong>{formatVnd(day.ticketRevenue + day.fnbRevenue)}</strong>
          <span>Tổng</span>
        </li>
      </ul>
    </div>
  )
}

export function RevenueChart({ days }) {
  const ticks = niceTicks(Math.max(...days.map((d) => d.ticketRevenue + d.fnbRevenue), 0))

  return (
    <section className="chart-card" aria-labelledby="revenue-chart-title">
      <header className="chart-head">
        <h2 id="revenue-chart-title">Doanh thu theo ngày</h2>
        <ul className="chart-legend" aria-label="Chú thích">
          {SERIES.map((s) => (
            <li key={s.key}>
              <span className="key-box" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      </header>

      <div className="chart-body">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--line)' }}
              minTickGap={12}
            />
            <YAxis
              domain={[0, ticks[ticks.length - 1]]}
              ticks={ticks}
              tickFormatter={formatCompact}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip
              content={<RevenueTooltip />}
              cursor={{ fill: 'var(--elev)', fillOpacity: 0.5 }}
              isAnimationActive={false}
            />
            {SERIES.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                stackId="revenue"
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth={2}
                maxBarSize={24}
                isAnimationActive={false}
                radius={i === SERIES.length - 1 ? [4, 4, 0, 0] : 0}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="chart-table">
        <summary>Xem dạng bảng</summary>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Ngày</th>
                <th scope="col" className="num">
                  Vé
                </th>
                <th scope="col" className="num">
                  Bắp nước (F&amp;B)
                </th>
                <th scope="col" className="num">
                  Tổng
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date}>
                  <td>{formatLongDate(d.date)}</td>
                  <td className="num">{formatVnd(d.ticketRevenue)}</td>
                  <td className="num">{formatVnd(d.fnbRevenue)}</td>
                  <td className="num">{formatVnd(d.ticketRevenue + d.fnbRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
