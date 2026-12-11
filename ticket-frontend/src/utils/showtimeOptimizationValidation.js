import { shiftDate, todayVN } from './schedule'

export function mondayOf(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  const distanceToMonday = weekday === 0 ? -6 : 1 - weekday
  return shiftDate(isoDate, distanceToMonday)
}

export function isMonday(isoDate) {
  if (!isoDate) return false
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 1
}

export function getCurrentWeekStart() {
  return mondayOf(todayVN())
}

export function validateWeekStart(weekStart, currentWeekStart = getCurrentWeekStart()) {
  if (!isMonday(weekStart)) return 'Tuần bắt đầu phải là thứ Hai.'
  if (weekStart < currentWeekStart) return 'Tuần bắt đầu không được trước tuần hiện tại.'
  return ''
}
