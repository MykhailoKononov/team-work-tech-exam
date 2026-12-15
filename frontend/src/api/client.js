// Client for the FastAPI backend (backend/README.md).
// In development Vite proxies /api to http://127.0.0.1:8000 (vite.config.js),
// so no CORS setup is needed. Set VITE_API_URL to call another server.

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

export const PAGE_LIMIT_MAX = 100

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {} } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const OFFLINE_MESSAGE = 'Can’t reach the API. Make sure the backend is running on port 8000.'

/** Turns a FastAPI error response into an ApiError with per-field messages where possible. */
export function toApiError(status, body) {
  const detail = body?.detail

  if (Array.isArray(detail)) {
    const fieldErrors = {}
    const other = []
    for (const issue of detail) {
      const field = issue.loc?.at(-1)
      const message = String(issue.msg ?? 'Invalid value').replace(/^Value error, /, '')
      if (typeof field === 'string' && field !== 'body') fieldErrors[field] ??= message
      else other.push(message)
    }
    return new ApiError(other[0] ?? 'Some fields are invalid', { status, fieldErrors })
  }

  if (status === 409) {
    return new ApiError(detail ?? 'This email is already in use', {
      status,
      fieldErrors: { email: 'Another student already uses this email' },
    })
  }

  if (typeof detail === 'string') return new ApiError(detail, { status })
  // No JSON body on a 5xx usually means the dev proxy could not reach the backend.
  if (status >= 500) return new ApiError(OFFLINE_MESSAGE, { status })
  return new ApiError(`Request failed with status ${status}`, { status })
}

export function toQuery(params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === '' || value == null || value === false) continue
    query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(OFFLINE_MESSAGE)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) throw toApiError(response.status, data)
  return data
}

const studentPath = (id) => `/students/${encodeURIComponent(id)}`

export const api = {
  health: () => request('/health'),

  /** params: search, group, year, sort, desc, limit, offset → { items, total, limit, offset } */
  listStudents: (params) => request(`/students${toQuery(params)}`),

  /** Every student matching the filters, fetched page by page (the API caps limit at 100). */
  async listAllStudents(params = {}) {
    const all = []
    for (let offset = 0; ; offset += PAGE_LIMIT_MAX) {
      const page = await this.listStudents({ ...params, limit: PAGE_LIMIT_MAX, offset })
      all.push(...page.items)
      if (all.length >= page.total || !page.items.length) return all
    }
  },

  stats: () => request('/students/stats'),
  getStudent: (id) => request(studentPath(id)),
  createStudent: (data) => request('/students', { method: 'POST', body: data }),
  /** PATCH: send only the fields that changed. */
  updateStudent: (id, changes) => request(studentPath(id), { method: 'PATCH', body: changes }),
  deleteStudent: (id) => request(studentPath(id), { method: 'DELETE' }),
}
