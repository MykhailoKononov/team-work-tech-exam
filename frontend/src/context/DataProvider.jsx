import { useCallback, useMemo, useState } from 'react'
import { DataContext } from './hooks'

export function DataProvider({ children }) {
  const [revision, setRevision] = useState(0)
  const invalidate = useCallback(() => setRevision((r) => r + 1), [])
  const value = useMemo(() => ({ revision, invalidate }), [revision, invalidate])
  return <DataContext value={value}>{children}</DataContext>
}
