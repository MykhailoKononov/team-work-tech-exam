import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Hash,
  Layers,
  Mail,
  Pencil,
  RefreshCw,
  Trash2,
  TriangleAlert,
  UserX,
  Users,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api/client'
import { Avatar, Card, EmptyState, GradeBadge, Meter, Skeleton } from '../components/ui'
import { useData, useQuery, useStudentEditor } from '../context/hooks'
import { formatDateTime, formatGrade, hueFrom } from '../lib/format'
import { GRADE_MAX, GRADE_MIN, fullName, gradeLevel } from '../lib/students'

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="detail-row">
      <dt>
        <Icon size={15} aria-hidden="true" />
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div className="profile">
      <Skeleton width={110} height={14} />
      <div className="card profile-hero">
        <div className="profile-hero__cover" />
        <div className="profile-hero__body">
          <Skeleton width={88} height={88} radius="50%" className="profile-hero__avatar-skeleton" />
          <div className="profile-hero__info">
            <Skeleton width={220} height={24} />
            <Skeleton width={160} height={12} />
          </div>
        </div>
      </div>
      <div className="profile-grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card card--padded">
            <Skeleton width="50%" height={14} />
            <Skeleton height={80} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Comparison({ label, grade, reference }) {
  if (reference == null) return null
  const diff = grade == null ? null : Math.round((grade - reference) * 100) / 100
  return (
    <div className="compare">
      <span className="compare__label">{label}</span>
      <span className="compare__value">{formatGrade(reference)}</span>
      {diff != null && (
        <span className={`compare__delta${diff > 0 ? ' is-up' : diff < 0 ? ' is-down' : ''}`}>
          {diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : '± '}
          {Math.abs(diff).toFixed(2)}
        </span>
      )}
    </div>
  )
}

export default function StudentProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { openEdit, confirmDelete } = useStudentEditor()
  const { invalidate } = useData()
  const student = useQuery(`student:${id}`, () => api.getStudent(id), { keepPrevious: false })
  const stats = useQuery('stats', api.stats)
  const group = student.data?.group
  const classmates = useQuery(group ? `group:${group}` : null, () =>
    api.listStudents({ group, sort: 'last_name', limit: 100 }),
  )

  if (student.status === 'loading') return <ProfileSkeleton />

  if (student.status === 'error' && !student.data) {
    const missing = student.error?.status === 404 || student.error?.status === 422
    return (
      <div className="card">
        <EmptyState
          icon={missing ? UserX : TriangleAlert}
          title={missing ? 'Student not found' : 'Couldn’t load this student'}
          description={missing ? `There is no student with ID ${id}. They may have been deleted.` : student.error?.message}
          action={
            <div className="row-gap">
              <Link to="/students" className="btn btn--secondary">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to students
              </Link>
              {!missing && (
                <button type="button" className="btn btn--secondary" onClick={invalidate}>
                  <RefreshCw size={16} aria-hidden="true" />
                  Try again
                </button>
              )}
            </div>
          }
        />
      </div>
    )
  }

  const s = student.data
  const groupStats = stats.data?.by_group?.find((g) => g.group === s.group)
  const peers = (classmates.data?.items ?? []).filter((c) => c.id !== s.id)
  const peerTotal = Math.max(0, (classmates.data?.total ?? 1) - 1)

  return (
    <div className="profile">
      <Link to="/students" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        All students
      </Link>

      <section className="card profile-hero" style={{ '--hue': hueFrom(s.email || s.id) }}>
        <div className="profile-hero__cover" aria-hidden="true" />
        <div className="profile-hero__body">
          <span className="profile-hero__avatar">
            <Avatar student={s} size={88} />
          </span>
          <div className="profile-hero__info">
            <div className="profile-hero__title">
              <h1>{fullName(s)}</h1>
              <GradeBadge grade={s.average_grade} />
            </div>
            <p className="profile-hero__meta">
              <span className="mono">#{s.id}</span>
              <span aria-hidden="true">·</span>
              Group {s.group}
              <span aria-hidden="true">·</span>
              Year {s.year}
            </p>
          </div>
          <div className="profile-hero__actions">
            <button type="button" className="btn btn--secondary" onClick={() => openEdit(s)}>
              <Pencil size={16} aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              className="btn btn--danger-ghost"
              onClick={() => confirmDelete(s, { onDeleted: () => navigate('/students') })}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <Card title="Average grade" subtitle="Polish scale, 2.0 (fail) – 5.0 (very good)">
          <div className="metric">
            <div className="metric__head">
              <span className="metric__value">
                {formatGrade(s.average_grade)}
                <span className="metric__max"> / {GRADE_MAX.toFixed(2)}</span>
              </span>
            </div>
            <Meter
              value={s.average_grade}
              min={GRADE_MIN}
              max={GRADE_MAX}
              level={gradeLevel(s.average_grade)}
              label={`Average grade ${formatGrade(s.average_grade)} of ${GRADE_MAX.toFixed(2)}`}
            />
            <div className="meter-scale" aria-hidden="true">
              <span>2.0</span>
              <span>3.0</span>
              <span>4.0</span>
              <span>5.0</span>
            </div>
            {s.average_grade == null && <p className="metric__note">No grade recorded yet.</p>}
            {s.average_grade != null && s.average_grade < 3 && (
              <p className="metric__note metric__note--critical">
                <TriangleAlert size={13} aria-hidden="true" />
                Below 3.0, the passing grade
              </p>
            )}
          </div>
          <div className="compare-list">
            <Comparison label={`Group ${s.group} average`} grade={s.average_grade} reference={groupStats?.average_grade} />
            <Comparison label="All students average" grade={s.average_grade} reference={stats.data?.average_grade} />
          </div>
        </Card>

        <Card title="Details">
          <dl className="details">
            <DetailRow icon={Mail} label="Email">
              <a href={`mailto:${s.email}`} className="link">
                {s.email}
              </a>
            </DetailRow>
            <DetailRow icon={Layers} label="Group">
              <Link to={`/students?group=${encodeURIComponent(s.group)}`} className="link">
                {s.group}
              </Link>
            </DetailRow>
            <DetailRow icon={Hash} label="Year of study">
              Year {s.year}
            </DetailRow>
            <DetailRow icon={CalendarPlus} label="Added">
              {formatDateTime(s.created_at)}
            </DetailRow>
            <DetailRow icon={CalendarClock} label="Last updated">
              {formatDateTime(s.updated_at)}
            </DetailRow>
          </dl>
        </Card>

        <Card
          title={`Classmates in ${s.group}`}
          subtitle={classmates.data ? `${peerTotal} other ${peerTotal === 1 ? 'student' : 'students'}` : 'Loading…'}
        >
          {classmates.status === 'loading' ? (
            <Skeleton height={120} />
          ) : peers.length ? (
            <ul className="people people--compact">
              {peers.map((p) => (
                <li key={p.id}>
                  <Link to={`/students/${p.id}`} className="person-row">
                    <Avatar student={p} size={30} />
                    <span className="person-row__text">
                      <span className="person-row__name">{fullName(p)}</span>
                      <span className="person-row__meta">Year {p.year}</span>
                    </span>
                    <span className="grade-pill">{formatGrade(p.average_grade)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact icon={Users} title="No classmates yet" description={`${fullName(s)} is the only student in ${s.group}.`} />
          )}
        </Card>
      </div>
    </div>
  )
}
