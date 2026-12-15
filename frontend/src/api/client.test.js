import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, toApiError, toQuery } from './client.js'

afterEach(() => vi.unstubAllGlobals())

describe('toQuery', () => {
  it('skips empty values and false flags', () => {
    expect(toQuery({ search: 'ann', group: '', year: null, desc: false, limit: 10 })).toBe('?search=ann&limit=10')
    expect(toQuery({ desc: true })).toBe('?desc=true')
    expect(toQuery({})).toBe('')
  })
})

describe('toApiError', () => {
  it('maps FastAPI 422 details to form fields', () => {
    const error = toApiError(422, {
      detail: [
        { loc: ['body', 'year'], msg: 'Input should be less than or equal to 5' },
        { loc: ['body', 'email'], msg: 'value is not a valid email address' },
      ],
    })
    expect(error.status).toBe(422)
    expect(error.fieldErrors).toEqual({
      year: 'Input should be less than or equal to 5',
      email: 'value is not a valid email address',
    })
  })

  it('keeps body-level validation errors as the message', () => {
    const error = toApiError(422, { detail: [{ loc: ['body'], msg: 'Value error, Provide at least one field to update' }] })
    expect(error.message).toBe('Provide at least one field to update')
    expect(error.fieldErrors).toEqual({})
  })

  it('points a 409 at the email field', () => {
    const error = toApiError(409, { detail: 'Email anna@example.com is already in use' })
    expect(error.fieldErrors.email).toBeDefined()
    expect(error.message).toBe('Email anna@example.com is already in use')
  })

  it('explains a 5xx without a body as an unreachable backend', () => {
    expect(toApiError(502, null).message).toMatch(/backend is running/)
  })
})

describe('api', () => {
  it('sends JSON and returns null for 204', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(api.deleteStudent(7)).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith('/api/students/7', expect.objectContaining({ method: 'DELETE' }))
  })

  it('pages through every student for exports', async () => {
    const students = Array.from({ length: 150 }, (_, i) => ({ id: i + 1 }))
    const fetchMock = vi.fn(async (url) => {
      const params = new URL(url, 'http://localhost').searchParams
      const offset = Number(params.get('offset'))
      const limit = Number(params.get('limit'))
      return Response.json({ items: students.slice(offset, offset + limit), total: students.length, limit, offset })
    })
    vi.stubGlobal('fetch', fetchMock)
    const all = await api.listAllStudents({ group: 'CS-21' })
    expect(all).toHaveLength(150)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/students?group=CS-21&limit=100&offset=0')
  })

  it('turns a network failure into a readable error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.health()).rejects.toThrow(/Can’t reach the API/)
  })
})
