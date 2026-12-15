import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export const DataContext = createContext(null)
export const ToastContext = createContext(null)
export const EditorContext = createContext(null)

function useRequired(context, name) {
  const value = useContext(context)
  if (!value) throw new Error(`${name} must be used inside its provider`)
  return value
}

/** { revision, invalidate } — call invalidate() after a change so every query refetches. */
export const useData = () => useRequired(DataContext, 'useData')

/** toast({ title, description, tone: 'success' | 'error' | 'info', action }) */
export const useToast = () => useRequired(ToastContext, 'useToast')

/** openCreate(), openEdit(student), confirmDelete(student, { onDeleted }) */
export const useStudentEditor = () => useRequired(EditorContext, 'useStudentEditor')

/**
 * Loads data for `key` (any string that changes when the request changes; null = wait).
 * Refetches when the key changes or after invalidate(). With keepPrevious, old data stays
 * on screen while the next page loads, so tables don't flash.
 */
export function useQuery(key, fetcher, { keepPrevious = true } = {}) {
  const { revision } = useData()
  const [state, setState] = useState({ status: 'loading', data: undefined, error: null })
  const [nonce, setNonce] = useState(0)
  const fetcherRef = useRef(fetcher)
  const lastKey = useRef(key)

  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    if (key == null) return
    let cancelled = false
    const keyChanged = lastKey.current !== key
    lastKey.current = key
    setState((s) =>
      keyChanged && !keepPrevious
        ? { status: 'loading', data: undefined, error: null }
        : { ...s, status: s.data === undefined ? 'loading' : 'refreshing', error: null },
    )
    fetcherRef.current().then(
      (data) => !cancelled && setState({ status: 'ready', data, error: null }),
      (error) => !cancelled && setState((s) => ({ status: 'error', data: s.data, error })),
    )
    return () => {
      cancelled = true
    }
  }, [key, revision, nonce, keepPrevious])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { ...state, reload }
}
