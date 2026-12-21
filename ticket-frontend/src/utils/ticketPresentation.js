export function paymentLabel(status) {
  switch (status) {
    case 'PAID': return 'Đã thanh toán'
    case 'PENDING_PAYMENT': return 'Chờ thanh toán'
    case 'PAYMENT_FAILED': return 'Thanh toán thất bại'
    case 'CANCELLED': return 'Đã hủy'
    default: return 'Chưa xác nhận thanh toán'
  }
}

// A booking can contain ISSUED rows before payment. Never turn those into passes.
export function isDisplayableTicket(ticket) {
  return Boolean(
    ticket?.ticketCode?.trim() &&
    (ticket.status === 'CHECKED_IN' || (ticket.status === 'ISSUED' && ticket.qrPayload?.trim()))
  )
}

export function displayableTickets(order) {
  if (order?.status !== 'PAID' || !Array.isArray(order.tickets)) return []
  return order.tickets.filter(isDisplayableTicket)
}
