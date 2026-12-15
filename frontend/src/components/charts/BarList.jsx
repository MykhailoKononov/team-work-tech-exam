import { useChartTooltip } from './useChartTooltip'

const share = (value, total) => (total ? Math.round((value / total) * 100) : 0)

/**
 * Horizontal bar chart, one series, value at the bar tip.
 * Items: { key, label, value, note? }. `note` is printed in a trailing column (e.g. an average).
 */
export function BarList({ data, total, unit = 'students', onSelect, label, headers }) {
  const { containerRef, show, hide, tooltip } = useChartTooltip()
  const max = Math.max(1, ...data.map((d) => d.value))
  const hasNotes = data.some((d) => d.note != null)

  return (
    <div className={`barlist${hasNotes ? ' barlist--notes' : ''}`} ref={containerRef}>
      {headers && (
        <div className="barlist__head" aria-hidden="true">
          {headers.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
      )}
      <ul aria-label={label}>
        {data.map((d) => {
          const pct = share(d.value, total)
          const content = (
            <>
              <strong>{d.label}</strong>
              <span>
                {d.value} {unit} · {pct}% of total
              </span>
              {d.tooltip && <span>{d.tooltip}</span>}
            </>
          )
          const Row = onSelect ? 'button' : 'div'
          const showTip = (e) => show(e.currentTarget.querySelector('.barlist__bar'), content, 'end')
          return (
            <li key={d.key}>
              <Row
                {...(onSelect ? { type: 'button', onClick: () => onSelect(d) } : { tabIndex: 0 })}
                className="barlist__row"
                aria-label={`${d.label}: ${d.value} ${unit}, ${pct}% of total${d.tooltip ? `, ${d.tooltip}` : ''}`}
                onMouseEnter={showTip}
                onMouseLeave={hide}
                onFocus={showTip}
                onBlur={hide}
              >
                <span className="barlist__label">{d.label}</span>
                <span className="barlist__track">
                  <span className="barlist__bar" style={{ '--w': d.value / max }} />
                  <span className="barlist__value">{d.value}</span>
                </span>
                {hasNotes && <span className="barlist__note">{d.note ?? '—'}</span>}
              </Row>
            </li>
          )
        })}
      </ul>
      {tooltip}
    </div>
  )
}
