export const ROLE_LABELS = {
  ROLE_ADMIN: 'Quản trị viên',
  ROLE_STAFF: 'Nhân viên',
  ROLE_CUSTOMER: 'Khách hàng'
}

export const USER_STATUS_LABELS = {
  ACTIVE: 'Hoạt động',
  LOCKED: 'Đã khóa',
  SUSPENDED: 'Tạm ngưng'
}

const DATE_TIME = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh'
})

export const formatCreatedAt = (iso) => (iso ? DATE_TIME.format(new Date(iso)) : '')
