import { hueFrom, initials } from '../lib/format'
import { gradeBand } from '../lib/students'

export function Avatar({ student, size = 36 }) {
  return (
    <span
      className="avatar"
      style={{ '--size': `${size}px`, '--hue': hueFrom(student.email || student.id) }}
      aria-hidden="true"
    >
      {initials(student.first_name, student.last_name)}
    </span>
  )
}

/** Grade band as a label with a colored dot. The label carries the meaning; the dot only helps scanning. */
export function GradeBadge({ grade }) {
  const band = gradeBand(grade)
  return (
    <span className="badge" data-band={band.key}>
      <span className="badge__dot" aria-hidden="true" />
      {band.label}
    </span>
  )
}

export function Card({ title, subtitle, action, className = '', children }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card__header">
          <div>
            {title && <h2 className="card__title">{title}</h2>}
            {subtitle && <p className="card__subtitle">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="card__body">{children}</div>
    </section>
  )
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

export function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div className={`empty${compact ? ' empty--compact' : ''}`}>
      {Icon && (
        <span className="empty__icon" aria-hidden="true">
          <Icon size={22} />
        </span>
      )}
      <p className="empty__title">{title}</p>
      {description && <p className="empty__description">{description}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  )
}

export function Skeleton({ width = '100%', height = 14, radius, className = '' }) {
  return <span className={`skeleton ${className}`} style={{ width, height, borderRadius: radius }} aria-hidden="true" />
}

/**
 * Horizontal meter. The fill carries the level (normal → warning → critical);
 * callers always print the number next to it, so color never carries meaning alone.
 */
export function Meter({ value, min = 0, max = 100, label, level = 'normal', size = 'md' }) {
  const ratio = value == null ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)))
  return (
    <span
      className={`meter meter--${size}`}
      data-level={level}
      role="meter"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value ?? min}
      aria-label={label}
    >
      <span className="meter__fill" style={{ width: `${ratio * 100}%` }} />
    </span>
  )
}
