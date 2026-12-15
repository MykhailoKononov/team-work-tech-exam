/**
 * Parses a timestamp from the API. SQLite returns them without a timezone
 * ("2026-12-15T11:32:39.583086") although they are UTC, so a missing offset is read as UTC.
 */
export function parseApiDate(value) {
  if (!value) return null
  const text = String(value)
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(text)
  const date = new Date(hasZone || !text.includes('T') ? text : `${text}Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const longDateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

export function formatDate(value) {
  const date = parseApiDate(value)
  return date ? dateFormat.format(date) : '—'
}

export function formatDateTime(value) {
  const date = parseApiDate(value)
  return date ? dateTimeFormat.format(date) : '—'
}

export const formatLongDate = (date) => longDateFormat.format(date)

export const formatGrade = (grade) => (grade == null || Number.isNaN(Number(grade)) ? '—' : Number(grade).toFixed(2))

export function formatRelative(value, now = new Date()) {
  const date = parseApiDate(value)
  if (!date) return '—'
  const seconds = (date.getTime() - now.getTime()) / 1000
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export function greeting(date = new Date()) {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** Stable hue (0–359) for a string, used to tint avatars. */
export function hueFrom(text) {
  let hash = 0
  for (const ch of String(text)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0
  return hash % 360
}

export function initials(firstName = '', lastName = '') {
  return `${firstName.trim()[0] ?? ''}${lastName.trim()[0] ?? ''}`.toUpperCase()
}
