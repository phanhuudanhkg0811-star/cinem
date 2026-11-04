import { Icon } from './Icons'

export function TrailerModal({ isOpen, ytId, onClose }) {
  if (!isOpen) return null

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Trailer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <button
        className="icon-btn trailer-close"
        onClick={onClose}
        aria-label="Đóng trailer"
      >
        <Icon name="x" />
      </button>
      <div className="trailer-box">
        {ytId && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
            title="Trailer"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        )}
      </div>
    </div>
  )
}

