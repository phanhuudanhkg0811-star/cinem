import { useState, useRef, useEffect } from 'react'
import { Icon } from './Icons'

export function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Chọn một mục...',
  id,
  disabled = false,
  showSublabelInTrigger = true,
  ariaLabel,
  className = ''
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  const isEffectiveOpen = isOpen && !disabled
  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isEffectiveOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isEffectiveOpen])

  const handleSelect = (optValue) => {
    onChange(optValue)
    setIsOpen(false)
  }

  return (
    <div
      ref={containerRef}
      className={`custom-select-container ${isEffectiveOpen ? 'is-open' : ''} ${className}`.trim()}
      id={id}
      style={{ position: 'relative', width: '100%', minWidth: 0, maxWidth: '100%', zIndex: isEffectiveOpen ? 60 : 1 }}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className="custom-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={isEffectiveOpen}
        aria-label={ariaLabel}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flex: 1, minWidth: 0, overflow: 'hidden' }}>
          {selectedOption ? (
            <>
              <span
                className="custom-select-label"
                style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}
              >
                {selectedOption.label}
              </span>
              {showSublabelInTrigger && selectedOption.sublabel && (
                <span
                  className="custom-select-sublabel"
                  style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}
                >
                  {selectedOption.sublabel}
                </span>
              )}
            </>
          ) : (
            <span style={{ color: 'var(--muted)', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
              {placeholder}
            </span>
          )}
        </div>

        <span
          style={{
            color: 'var(--muted)',
            transition: 'transform 0.25s ease',
            transform: isEffectiveOpen ? 'rotate(180deg)' : 'none',
            display: 'flex',
            alignItems: 'center',
            marginLeft: 8,
            flexShrink: 0
          }}
        >
          <Icon name="chevron-down" />
        </span>
      </button>

      {/* Floating Options Menu */}
      {isEffectiveOpen && (
        <ul
          className="custom-select-menu"
          role="listbox"
          data-lenis-prevent
        >
          {options.length === 0 ? (
            <li style={{ padding: '12px 14px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>
              Không có lựa chọn nào khả dụng
            </li>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--gold)' : 'var(--text)' }}>
                      {opt.label}
                    </div>
                    {opt.sublabel && (
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                        {opt.sublabel}
                      </div>
                    )}
                  </div>

                  {isSelected && (
                    <span style={{ color: 'var(--gold)', marginLeft: 8 }}>
                      <Icon name="check" />
                    </span>
                  )}
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}

