import { describe, expect, it } from 'vitest'
import { changedFields, gradeBand, toCsv } from './students.js'

const student = {
  id: 1,
  first_name: 'Anna',
  last_name: 'Kowalska',
  email: 'anna@example.com',
  group: 'CS-21',
  year: 2,
  average_grade: 4.6,
  created_at: '2026-12-15T11:32:39.583086',
}

describe('changedFields', () => {
  it('returns only the fields that changed, for PATCH', () => {
    const next = { ...student, group: 'CS-22', average_grade: null }
    expect(changedFields(student, next)).toEqual({ group: 'CS-22', average_grade: null })
  })

  it('returns an empty object when nothing changed', () => {
    expect(changedFields(student, { ...student })).toEqual({})
  })

  it('never includes read-only fields', () => {
    expect(changedFields(student, { ...student, id: 99, created_at: 'x' })).toEqual({})
  })
})

describe('gradeBand', () => {
  it.each([
    [null, 'Not graded'],
    [5, 'Very good'],
    [4.5, 'Very good'],
    [4.2, 'Good'],
    [3, 'Satisfactory'],
    [2.9, 'Failing'],
  ])('%s → %s', (grade, label) => {
    expect(gradeBand(grade).label).toBe(label)
  })
})

describe('toCsv', () => {
  it('writes a header and one row per student', () => {
    const lines = toCsv([student]).split('\r\n')
    expect(lines[0]).toBe('ID,First name,Last name,Email,Group,Year,Average grade,Created at')
    expect(lines[1]).toBe('1,Anna,Kowalska,anna@example.com,CS-21,2,4.6,2026-12-15T11:32:39.583086')
  })

  it('quotes commas and neutralises formulas', () => {
    const line = toCsv([{ ...student, first_name: '=HYPERLINK("x")', last_name: 'Smith, Jr', average_grade: null }]).split('\r\n')[1]
    expect(line).toContain(`"'=HYPERLINK(""x"")"`)
    expect(line).toContain('"Smith, Jr"')
    expect(line).toContain('CS-21,2,,')
  })
})
