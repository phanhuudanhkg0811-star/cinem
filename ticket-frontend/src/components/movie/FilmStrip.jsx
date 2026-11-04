import '../../styles/catalog.css'

// Seven-day date selector. `days` comes from buildDays().
export function FilmStrip({ days, selected, onSelect }) {
  return (
    <div className="film-strip" role="tablist" aria-label="Chọn ngày chiếu">
      {days.map((d) => (
        <button
          key={d.iso}
          type="button"
          role="tab"
          aria-selected={d.iso === selected}
          className={`strip-day ${d.iso === selected ? 'active' : ''}`}
          onClick={() => onSelect(d.iso)}
        >
          <small>{d.weekday}</small>
          <strong>{d.day}</strong>
          <small>Th{d.month}</small>
        </button>
      ))}
    </div>
  )
}
