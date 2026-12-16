import { CalendarDays, Clock3 } from 'lucide-react'
import { formatReleaseDate } from '../../utils/movie'

// Keep the native picker and keyboard editing while showing Vietnamese dates at rest.
export function LocalDateField({ type, value, ...props }) {
  const date = type === 'date'
  return (
    <span className="local-field">
      <input type={type} value={value} {...props} />
      {value && (
        <span aria-hidden="true">
          {date ? formatReleaseDate(value) : value}
          {date ? <CalendarDays size={16} /> : <Clock3 size={16} />}
        </span>
      )}
    </span>
  )
}
