import { describe, expect, it } from 'vitest'
import { formatGrade, formatRelative, parseApiDate } from './format.js'

describe('parseApiDate', () => {
  it('reads timestamps without a timezone as UTC (SQLite drops it)', () => {
    expect(parseApiDate('2026-12-15T11:32:39.583086')?.toISOString()).toBe('2026-12-15T11:32:39.583Z')
  })

  it('keeps an explicit offset', () => {
    expect(parseApiDate('2026-12-15T12:00:00+01:00')?.toISOString()).toBe('2026-12-15T11:00:00.000Z')
  })

  it('returns null for empty or invalid input', () => {
    expect(parseApiDate('')).toBeNull()
    expect(parseApiDate('not a date')).toBeNull()
  })
})

describe('formatGrade', () => {
  it('shows two decimals or a dash', () => {
    expect(formatGrade(4.6)).toBe('4.60')
    expect(formatGrade(null)).toBe('—')
  })
})

describe('formatRelative', () => {
  it('describes past dates', () => {
    const now = new Date('2026-12-15T12:00:00Z')
    expect(formatRelative('2026-12-15T09:00:00', now)).toBe('3 hours ago')
    expect(formatRelative('2026-12-15T11:59:50', now)).toBe('just now')
  })
})
