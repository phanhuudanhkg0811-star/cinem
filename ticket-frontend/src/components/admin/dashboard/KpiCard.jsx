// One headline figure. `meter` (0..1) draws a thin progress track under the value.
export function KpiCard({ label, value, hint, meter, hero = false }) {
  const fill = meter === undefined ? null : Math.min(Math.max(meter, 0), 1)
  return (
    <article className={`kpi-card ${hero ? 'kpi-hero' : ''}`}>
      <h2 className="kpi-label">{label}</h2>
      <p className="kpi-value">{value}</p>
      {fill !== null && (
        <div
          className="kpi-meter"
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fill * 100)}
        >
          <span style={{ width: `${fill * 100}%` }} />
        </div>
      )}
      {hint && <div className="kpi-hint">{hint}</div>}
    </article>
  )
}
