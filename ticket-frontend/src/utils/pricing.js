export const RULE_TYPE_LABELS = {
  TIME_SLOT: 'Khung giờ',
  DAY_OF_WEEK: 'Ngày trong tuần',
  HOLIDAY: 'Ngày lễ',
  CUSTOMER_TYPE: 'Loại khách'
}

export const ADJUSTMENT_TYPE_LABELS = {
  FIXED: 'Cố định (VND)',
  PERCENT: 'Phần trăm'
}

export const CUSTOMER_TYPE_LABELS = {
  STUDENT: 'Học sinh, sinh viên',
  SENIOR: 'Người cao tuổi',
  MEMBER: 'Thành viên'
}

// 1 = Monday ... 7 = Sunday, as the API expects.
export const WEEKDAYS = [
  { value: 1, label: 'T2' },
  { value: 2, label: 'T3' },
  { value: 3, label: 'T4' },
  { value: 4, label: 'T5' },
  { value: 5, label: 'T6' },
  { value: 6, label: 'T7' },
  { value: 7, label: 'CN' }
]

// Matrix seat types (BLOCKED seats have no price).
export const PRICED_SEAT_TYPES = ['STANDARD', 'VIP', 'SWEETBOX']

export const isDiscountRule = (rule) => rule.ruleType === 'CUSTOMER_TYPE'

const hhmm = (t) => (t ? String(t).slice(0, 5) : '')

export function describeCondition(rule) {
  switch (rule.ruleType) {
    case 'TIME_SLOT':
      return `${hhmm(rule.startTime)} - ${hhmm(rule.endTime)}`
    case 'DAY_OF_WEEK':
      return WEEKDAYS.filter((d) => (rule.daysOfWeek ?? []).includes(d.value))
        .map((d) => d.label)
        .join(', ')
    case 'HOLIDAY':
      return [...(rule.holidayDates ?? [])].sort().join(', ')
    case 'CUSTOMER_TYPE':
      return CUSTOMER_TYPE_LABELS[rule.customerType] ?? ''
    default:
      return ''
  }
}

export function describeAdjustment(rule, formatPrice) {
  const sign = isDiscountRule(rule) ? '-' : '+'
  return rule.adjustmentType === 'PERCENT'
    ? `${sign}${rule.adjustmentValue}%`
    : `${sign}${formatPrice(rule.adjustmentValue)}`
}

export function describeEffective(rule) {
  return rule.effectiveTo ? `${rule.effectiveFrom} → ${rule.effectiveTo}` : `Từ ${rule.effectiveFrom}`
}

// Today's date (YYYY-MM-DD) in Vietnam, regardless of the browser time zone.
export const todayInVietnam = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
