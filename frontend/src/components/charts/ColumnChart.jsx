import { useChartTooltip } from './useChartTooltip'

/** Vertical column chart, one series, with the value printed on each cap. Items: { key, label, value }. */
export function ColumnChart({ data, unit = 'students', label }) {
  const { containerRef, show, hide, tooltip } = useChartTooltip()
  const max = Math.max(1, ...data.map((d) => d.value))
  const total = data.reduce((sum, d) => sum + d.value, 0)

  return (
    <div className="columns" ref={containerRef}>
      <ul className="columns__plot" aria-label={label}>
        {data.map((d) => {
          const pct = total ? Math.round((d.value / total) * 100) : 0
          const content = (
            <>
              <strong>{d.label}</strong>
              <span>
                {d.value} {unit} · {pct}%
              </span>
            </>
          )
          const showTip = (e) => show(e.currentTarget.querySelector('.columns__bar'), content)
          return (
            <li
              key={d.key}
              className="columns__slot"
              tabIndex={0}
              aria-label={`${d.label}: ${d.value} ${unit}, ${pct}%`}
              onMouseEnter={showTip}
              onMouseLeave={hide}
              onFocus={showTip}
              onBlur={hide}
            >
              <span className="columns__value">{d.value}</span>
              <span className="columns__bar" style={{ '--h': d.value / max }} />
            </li>
          )
        })}
      </ul>
      <div className="columns__axis" aria-hidden="true">
        {data.map((d) => (
          <span key={d.key}>{d.axisLabel ?? d.label}</span>
        ))}
      </div>
      {tooltip}
    </div>
  )
}
