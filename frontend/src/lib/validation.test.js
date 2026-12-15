import { describe, expect, it } from 'vitest'
import { toPayload, validateStudent } from './validation.js'

const valid = {
  first_name: 'Anna',
  last_name: 'Kowalska',
  email: 'anna@example.com',
  group: 'CS-21',
  year: '2',
  average_grade: '4.5',
}

describe('validateStudent', () => {
  it('accepts a valid student', () => {
    expect(validateStudent(valid)).toEqual({})
  })

  it('accepts an empty grade, like the API', () => {
    expect(validateStudent({ ...valid, average_grade: '' })).toEqual({})
  })

  it('requires names, email and group, ignoring whitespace', () => {
    const errors = validateStudent({ ...valid, first_name: '   ', last_name: '', email: '', group: ' ' })
    expect(Object.keys(errors).sort()).toEqual(['email', 'first_name', 'group', 'last_name'])
  })

  it('mirrors the backend limits', () => {
    expect(validateStudent({ ...valid, first_name: 'a'.repeat(51) }).first_name).toMatch(/at most 50/)
    expect(validateStudent({ ...valid, group: 'G'.repeat(21) }).group).toMatch(/at most 20/)
    expect(validateStudent({ ...valid, year: '6' }).year).toBeDefined()
    expect(validateStudent({ ...valid, year: '5' }).year).toBeUndefined()
    expect(validateStudent({ ...valid, average_grade: '1.9' }).average_grade).toBeDefined()
    expect(validateStudent({ ...valid, average_grade: '5.01' }).average_grade).toBeDefined()
    expect(validateStudent({ ...valid, average_grade: '2' }).average_grade).toBeUndefined()
  })

  it('rejects a malformed email', () => {
    expect(validateStudent({ ...valid, email: 'not-an-email' }).email).toBeDefined()
  })
})

describe('toPayload', () => {
  it('trims text, lowercases email and converts numbers', () => {
    expect(toPayload({ ...valid, first_name: ' Anna ', email: ' ANNA@Example.com ', average_grade: '4.456' })).toEqual({
      first_name: 'Anna',
      last_name: 'Kowalska',
      email: 'anna@example.com',
      group: 'CS-21',
      year: 2,
      average_grade: 4.46,
    })
  })

  it('sends null for an empty grade', () => {
    expect(toPayload({ ...valid, average_grade: '' }).average_grade).toBeNull()
  })
})
