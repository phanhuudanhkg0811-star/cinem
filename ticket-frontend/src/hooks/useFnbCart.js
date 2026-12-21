import { useRef, useState } from 'react'
import { fnbService } from '../services/fnbService'

// A quote is valid only for the cart that requested it, including a reply
// still in flight when the customer goes back to change an item.
export function useFnbCart(user, channel) {
  const [cart, setCart] = useState({})
  const [couponCode, setCode] = useState('')
  const [preview, setPreview] = useState(null)
  const request = useRef(0)

  function clearPreview() {
    request.current++
    setPreview(null)
  }

  function setCouponCode(code) {
    clearPreview()
    setCode(code.toUpperCase())
  }

  function handleInc(id) {
    clearPreview()
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }))
  }

  function handleDec(id) {
    clearPreview()
    setCart((prev) => {
      const next = { ...prev }
      if (next[id] > 1) next[id] -= 1
      else delete next[id]
      return next
    })
  }

  function handleRemoveItem(id) {
    clearPreview()
    setCart((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  }

  function handleClearFnb() {
    clearPreview()
    setCart({})
  }

  async function applyCoupon(subtotal, rawCode = couponCode) {
    const id = ++request.current
    const code = rawCode.trim().toUpperCase()
    setCode(code)
    if (!user || !code) {
      setPreview({ error: user ? 'Vui lòng nhập mã giảm giá.' : 'Vui lòng đăng nhập để sử dụng mã ưu đãi.' })
      return
    }

    setPreview({ loading: true })
    try {
      const coupon = await fnbService.validateCoupon(code, subtotal, channel)
      if (id !== request.current) return
      setPreview({ coupon, userId: user.id })
      return coupon
    } catch (err) {
      if (id !== request.current) return
      setPreview({ error: err.response?.data?.message || err.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.' })
    }
  }

  return {
    cart, handleInc, handleDec, handleRemoveItem, handleClearFnb,
    couponCode, setCouponCode, applyCoupon,
    appliedCoupon: user && preview?.userId === user.id ? preview?.coupon : null,
    isApplyingCoupon: Boolean(preview?.loading),
    couponError: preview?.error || ''
  }
}
