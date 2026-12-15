// Field names follow the API (snake_case), so data goes to and from the backend unchanged.

export const YEARS = [1, 2, 3, 4, 5]
export const GRADE_MIN = 2
export const GRADE_MAX = 5
export const EDITABLE_FIELDS = ['first_name', 'last_name', 'email', 'group', 'year', 'average_grade']

/** Sort keys the API accepts, with their table labels. */
export const SORT_FIELDS = ['id', 'last_name', 'group', 'year', 'average_grade', 'created_at']

export const fullName = (s) => `${s.first_name ?? ''} ${s.last_name ?? ''}`.trim()

/** Bands on the Polish 2.0–5.0 scale. Always shown with a text label, never color alone. */
export function gradeBand(grade) {
  if (grade == null) return { key: 'none', label: 'Not graded' }
  if (grade >= 4.5) return { key: 'very-good', label: 'Very good' }
  if (grade >= 4) return { key: 'good', label: 'Good' }
  if (grade >= 3) return { key: 'satisfactory', label: 'Satisfactory' }
  return { key: 'failing', label: 'Failing' }
}

/** Meter level for a grade: below 3.0 is a failing average. */
export const gradeLevel = (grade) => (grade != null && grade < 3 ? 'critical' : 'normal')

/** Only the fields that differ, for a PATCH request. */
export function changedFields(original, next) {
  const changes = {}
  for (const field of EDITABLE_FIELDS) {
    if (field in next && next[field] !== original[field]) changes[field] = next[field]
  }
  return changes
}

const CSV_COLUMNS = [
  ['id', 'ID'],
  ['first_name', 'First name'],
  ['last_name', 'Last name'],
  ['email', 'Email'],
  ['group', 'Group'],
  ['year', 'Year'],
  ['average_grade', 'Average grade'],
  ['created_at', 'Created at'],
]

function csvCell(value) {
  let text = String(value ?? '')
  // Stop spreadsheet apps from running a cell as a formula (CSV injection).
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(students) {
  const header = CSV_COLUMNS.map(([, label]) => label).join(',')
  const rows = students.map((s) => CSV_COLUMNS.map(([key]) => csvCell(s[key])).join(','))
  return [header, ...rows].join('\r\n')
}
