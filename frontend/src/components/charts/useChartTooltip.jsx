import { useCallback, useRef, useState } from 'react'

/**
 * Hover/focus tooltip for chart marks. Attach `containerRef` to a position:relative
 * wrapper, call show(markElement, content) on enter/focus and hide() on leave/blur.
 */
export function useChartTooltip() {
  const containerRef = useRef(null)
  const [tip, setTip] = useState(null)

  const show = useCallback((mark, content, align = 'center') => {
    const container = containerRef.current
    if (!container || !mark) return
    const box = container.getBoundingClientRect()
    const rect = mark.getBoundingClientRect()
    const rawX = align === 'end' ? rect.right - box.left : rect.left + rect.width / 2 - box.left
    const x = Math.min(Math.max(rawX, 72), box.width - 72)
    setTip({ x, y: rect.top - box.top, content })
  }, [])

  const hide = useCallback(() => setTip(null), [])

  const tooltip = tip && (
    <div className="chart-tooltip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  )

  return { containerRef, show, hide, tooltip }
}
