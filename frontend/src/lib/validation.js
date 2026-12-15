import { GRADE_MAX, GRADE_MIN, YEARS } from './students.js'

// Same rules as backend/app/schemas.py, so most mistakes are caught before the request.
// The API still has the final word (for example, duplicate emails come back as 409).

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function checkText(value, label, max) {
  const text = String(value ?? '').trim()
  if (!text) return `${label} is required`
  if (text.length > max) return `${label} must be at most ${max} characters`
  return null
}

/** Returns { field: message }. An empty object means the values are valid. */
export function validateStudent(values) {
  const errors = {}
  const set = (field, message) => {
    if (message) errors[field] = message
  }

  set('first_name', checkText(values.first_name, 'First name', 50))
  set('last_name', checkText(values.last_name, 'Last name', 50))

  const email = String(values.email ?? '').trim()
  if (!email) set('email', 'Email is required')
  else if (!EMAIL_RE.test(email)) set('email', 'Enter a valid email, e.g. name@uni.edu')

  set('group', checkText(values.group, 'Group', 20))

  if (!YEARS.includes(Number(values.year))) set('year', `Choose a year from 1 to ${YEARS.length}`)

  if (values.average_grade !== '' && values.average_grade != null) {
    const grade = Number(values.average_grade)
    if (!Number.isFinite(grade) || grade < GRADE_MIN || grade > GRADE_MAX) {
      set('average_grade', `Grade must be between ${GRADE_MIN.toFixed(1)} and ${GRADE_MAX.toFixed(1)}`)
    }
  }

  return errors
}

/** Form values → API payload. Call after validateStudent passes. */
export function toPayload(values) {
  const grade = values.average_grade
  return {
    first_name: values.first_name.trim(),
    last_name: values.last_name.trim(),
    email: values.email.trim().toLowerCase(),
    group: values.group.trim(),
    year: Number(values.year),
    average_grade: grade === '' || grade == null ? null : Math.round(Number(grade) * 100) / 100,
  }
}
