import { useState } from 'react'
import { Icon } from './Icons'
import { FNB, vnd } from '../../services/mockData'

export function FnbDrawer({ isOpen, onClose, onAddOrder }) {
  const [cart, setCart] = useState({})

  if (!isOpen) return null

  const handleInc = (id) => {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }))
  }

  const handleDec = (id) => {
    setCart((prev) => {
      const next = { ...prev }
      if (next[id] > 1) {
        next[id] -= 1
      } else {
        delete next[id]
      }
      return next
    })
  }

  const total = FNB.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price, 0)
  const totalCount = Object.values(cart).reduce((a, b) => a + b, 0)

  const handleConfirm = () => {
    if (totalCount === 0) {
      alert('Vui lòng chọn ít nhất một món trước khi thêm vào đơn.')
      return
    }
    onAddOrder(totalCount)
    onClose()
  }

  return (
    <div
      className="overlay open"
      role="dialog"
      aria-modal="true"
      aria-label="Đặt bắp nước"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="drawer">
        <div className="drawer-head">
          <h3>Bắp nước</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            <Icon name="x" />
          </button>
        </div>

        <div className="drawer-list">
          {FNB.map((item) => (
            <div key={item.id} className="fnb">
              <img src={item.img} alt={item.name} />
              <div>
                <strong>{item.name}</strong>
                <small>{vnd(item.price)}</small>
              </div>
              <div className="qty">
                <button
                  type="button"
                  onClick={() => handleDec(item.id)}
                  aria-label={`Bớt ${item.name}`}
                >
                  −
                </button>
                <span>{cart[item.id] || 0}</span>
                <button
                  type="button"
                  onClick={() => handleInc(item.id)}
                  aria-label={`Thêm ${item.name}`}
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="drawer-foot">
          <div className="drawer-total">
            <span>Tạm tính</span>
            <strong>{vnd(total)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-gold"
            onClick={handleConfirm}
            style={{ justifyContent: 'center' }}
          >
            Thêm vào đơn
          </button>
        </div>
      </div>
    </div>
  )
}

