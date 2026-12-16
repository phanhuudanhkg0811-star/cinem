import { formatClock } from './staff'

export function isFulfilled(order) {
  return order?.fulfillmentStatus === 'FULFILLED'
}

export function isCancelled(order) {
  return order?.fulfillmentStatus === 'CANCELLED'
}

export function fulfilledText(order) {
  const time = order?.fulfilledAt ? formatClock(order.fulfilledAt).slice(0, 5) : ''
  return `Đã giao${time ? ` lúc ${time}` : ''}${order?.fulfilledByName ? ` bởi ${order.fulfilledByName}` : ''}`
}

export function fnbErrorMessage(err) {
  const status = err?.response?.status
  if (status === 403) return 'Tài khoản không có quyền giao bắp nước.'
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
  return err?.response?.data?.message || 'Không kết nối được máy chủ. Vui lòng thử lại.'
}
