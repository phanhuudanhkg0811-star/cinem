import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatNumber, formatPercent } from '../../../utils/format'
import { foldGenres, OTHER_GENRE_KEY } from '../../../utils/dashboard'

// Colors follow donut rank on purpose: the legend text carries the meaning, and genreId-based colors would collide.
// The folded tail is always neutral gray.
const sliceColor = (slice, index) =>
  slice.key === OTHER_GENRE_KEY ? 'var(--viz-other)' : `var(--viz-cat-${index + 1})`

function GenreTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const slice = payload[0].payload
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{slice.name}</p>
      <ul>
        <li>
          <strong>{formatPercent(slice.share)}</strong>
          <span>{formatNumber(slice.ticketsSold)} vé</span>
        </li>
      </ul>
    </div>
  )
}

export function GenreShareChart({ genres }) {
  const slices = foldGenres(genres)
  const leader = slices[0]

  return (
    <section className="chart-card" aria-labelledby="genre-chart-title">
      <header className="chart-head">
        <h2 id="genre-chart-title">Vé theo thể loại</h2>
      </header>

      {slices.length === 0 ? (
        <p className="chart-empty">Chưa có vé nào được bán trong khoảng này.</p>
      ) : (
        <>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="ticketsSold"
                  nameKey="name"
                  innerRadius="66%"
                  outerRadius="96%"
                  startAngle={90}
                  endAngle={-270}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {slices.map((slice, i) => (
                    <Cell key={slice.key} fill={sliceColor(slice, i)} />
                  ))}
                </Pie>
                <Tooltip content={<GenreTooltip />} isAnimationActive={false} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center" aria-hidden="true">
              <small>Dẫn đầu</small>
              <strong>{formatPercent(leader.share)}</strong>
              <span>{leader.name}</span>
            </div>
          </div>

          <ul className="genre-list">
            {slices.map((slice, i) => (
              <li key={slice.key}>
                <span className="key-box" style={{ background: sliceColor(slice, i) }} aria-hidden="true" />
                <span className="genre-name">{slice.name}</span>
                <span className="genre-share">{formatPercent(slice.share)}</span>
                <span className="genre-count">{formatNumber(slice.ticketsSold)} vé</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="chart-note">Phim nhiều thể loại được tính cho từng thể loại.</p>
    </section>
  )
}
