import '../../styles/catalog.css'

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <strong>Không tải được dữ liệu</strong>
      <p>{message || 'Đã xảy ra lỗi. Vui lòng thử lại.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, children }) {
  return (
    <div className="state-box">
      {title && <strong>{title}</strong>}
      {children && <p>{children}</p>}
    </div>
  )
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="movie-grid" aria-busy="true" aria-label="Đang tải">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="movie-skel" />
      ))}
    </div>
  )
}
