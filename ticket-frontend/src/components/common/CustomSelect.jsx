import { useState, useRef, useEffect } from 'react'
import { Icon } from './Icons'

export function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Chọn một mục...',
  id,
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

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

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSelect = (optValue) => {
    onChange(optValue)
    setIsOpen(false)
  }

  return (
    <div
      ref={containerRef}
      className="custom-select-container"
      id={id}
      style={{ position: 'relative', width: '100%' }}
    >
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="custom-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
          {selectedOption ? (
            <>
              <span className="custom-select-label">{selectedOption.label}</span>
              {selectedOption.sublabel && (
                <span className="custom-select-sublabel">{selectedOption.sublabel}</span>
              )}
            </>
          ) : (
            <span style={{ color: 'var(--muted)', fontSize: 14 }}>{placeholder}</span>
          )}
        </div>

        <span
          style={{
            color: 'var(--muted)',
            transition: 'transform 0.25s ease',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            display: 'flex',
            alignItems: 'center',
            marginLeft: 8
          }}
        >
          <Icon name="chevron-down" />
        </span>
      </button>

      {/* Floating Options Menu */}
      {isOpen && (
        <ul
          className="custom-select-menu"
          role="listbox"
        >
          {options.map((opt) => {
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
          })}
        </ul>
      )}
    </div>
  )
}
