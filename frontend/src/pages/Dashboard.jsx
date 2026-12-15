import { ArrowUpRight, Award, Layers, RefreshCw, Sigma, TriangleAlert, Trophy, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api/client'
import { BarList } from '../components/charts/BarList'
import { ColumnChart } from '../components/charts/ColumnChart'
import { Avatar, Card, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { useData, useQuery, useStudentEditor } from '../context/hooks'
import { formatGrade, formatLongDate, formatRelative, greeting } from '../lib/format'
import { YEARS, fullName, gradeBand } from '../lib/students'

const MAX_GROUP_ROWS = 8

function StatTile({ icon: Icon, label, value, meta, loading }) {
  return (
    <div className="card tile">
      <div className="tile__top">
        <span className="tile__label">{label}</span>
        <span className="tile__icon" aria-hidden="true">
          <Icon size={18} />
        </span>
      </div>
      {loading ? <Skeleton width={96} height={30} /> : <span className="tile__value">{value}</span>}
      <span className="tile__meta">{loading ? <Skeleton width={140} height={12} /> : meta}</span>
    </div>
  )
}

function PersonRow({ student, aside }) {
  return (
    <li>
      <Link to={`/students/${student.id}`} className="person-row">
        <Avatar student={student} size={34} />
        <span className="person-row__text">
          <span className="person-row__name">{fullName(student)}</span>
          <span className="person-row__meta">
            {student.group} · Year {student.year}
          </span>
        </span>
        <span className="person-row__aside">{aside}</span>
      </Link>
    </li>
  )
}

function PeopleList({ query, empty, renderAside, ordered = false }) {
  if (query.status === 'loading') {
    return (
      <ul className="people">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="person-row">
            <Skeleton width={34} height={34} radius="50%" />
            <span className="person-row__text">
              <Skeleton width="60%" height={12} />
              <Skeleton width="40%" height={10} />
            </span>
          </li>
        ))}
      </ul>
    )
  }
  const items = query.data?.items ?? []
  if (!items.length) return <EmptyState compact icon={Users} title={empty} />
  const List = ordered ? 'ol' : 'ul'
  return (
    <List className="people">
      {items.map((s, i) => (
        <PersonRow key={s.id} student={s} aside={renderAside(s, i)} />
      ))}
    </List>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { openCreate } = useStudentEditor()
  const [openedAt] = useState(() => new Date())
  const { invalidate } = useData()
  const stats = useQuery('stats', api.stats)
  const top = useQuery('top-students', () => api.listStudents({ sort: 'average_grade', desc: true, limit: 5 }))
  const recent = useQuery('recent-students', () => api.listStudents({ sort: 'created_at', desc: true, limit: 5 }))

  const header = (
    <PageHeader
      eyebrow={formatLongDate(openedAt)}
      title={greeting(openedAt)}
      description="Here’s a snapshot of your students, groups and grades."
      actions={
        <>
          <Link to="/students" className="btn btn--secondary">
            <Users size={16} aria-hidden="true" />
            All students
          </Link>
        </>
      }
    />
  )

  if (stats.status === 'error' && !stats.data) {
    return (
      <>
        {header}
        <div className="card">
          <EmptyState
            icon={TriangleAlert}
            title="Couldn’t load the dashboard"
            description={stats.error?.message}
            action={
              <button type="button" className="btn btn--secondary" onClick={invalidate}>
                <RefreshCw size={16} aria-hidden="true" />
                Try again
              </button>
            }
          />
        </div>
      </>
    )
  }

  const loading = stats.status === 'loading'
  const s = stats.data
  const groups = [...(s?.by_group ?? [])].sort((a, b) => b.count - a.count || a.group.localeCompare(b.group))
  const graded = groups.filter((g) => g.average_grade != null)
  const largest = groups[0]
  const best = [...graded].sort((a, b) => b.average_grade - a.average_grade)[0]
  const years = YEARS.map((y) => ({ key: y, label: `Year ${y}`, axisLabel: `Year ${y}`, value: s?.by_year?.[y] ?? 0 }))

  if (s && s.total_students === 0) {
    return (
      <>
        {header}
        <div className="card">
          <EmptyState
            icon={UserPlus}
            title="No students yet"
            description="Add the first student, or fill the database with demo data: run python -m app.seed in the backend folder."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <UserPlus size={16} aria-hidden="true" />
                Add student
              </button>
            }
          />
        </div>
      </>
    )
  }

  return (
    <>
      {header}

      <section className="tiles" aria-label="Key numbers">
        <StatTile
          icon={Users}
          label="Total students"
          loading={loading}
          value={s?.total_students.toLocaleString('en')}
          meta={`In ${groups.length} ${groups.length === 1 ? 'group' : 'groups'}`}
        />
        <StatTile
          icon={Sigma}
          label="Average grade"
          loading={loading}
          value={
            <>
              {formatGrade(s?.average_grade)}
              <span className="tile__unit"> / 5.00</span>
            </>
          }
          meta={s?.average_grade == null ? 'No grades yet' : `${gradeBand(s.average_grade).label} on the 2–5 scale`}
        />
        <StatTile
          icon={Layers}
          label="Largest group"
          loading={loading}
          value={largest?.group ?? '—'}
          meta={largest ? `${largest.count} ${largest.count === 1 ? 'student' : 'students'}` : 'No groups yet'}
        />
        <StatTile
          icon={Award}
          label="Best group average"
          loading={loading}
          value={best?.group ?? '—'}
          meta={best ? `Average grade ${formatGrade(best.average_grade)}` : 'No grades yet'}
        />
      </section>

      <div className="dash-grid">
        <Card
          className="span-7"
          title="Groups"
          subtitle="Students per group · click a group to see its students"
          action={
            groups.length > MAX_GROUP_ROWS && (
              <Link to="/students" className="link-more">
                All {groups.length} groups <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            )
          }
        >
          {loading ? (
            <Skeleton height={200} />
          ) : (
            <BarList
              label="Students per group"
              headers={['Group', 'Students', 'Avg grade']}
              total={s.total_students}
              data={groups.slice(0, MAX_GROUP_ROWS).map((g) => ({
                key: g.group,
                label: g.group,
                value: g.count,
                note: formatGrade(g.average_grade),
                tooltip: `Average grade ${formatGrade(g.average_grade)}`,
              }))}
              onSelect={(d) => navigate(`/students?group=${encodeURIComponent(d.key)}`)}
            />
          )}
        </Card>

        <Card className="span-5" title="Students by year" subtitle="Year of study, all groups">
          {loading ? <Skeleton height={200} /> : <ColumnChart label="Students by year of study" data={years} />}
        </Card>

        <Card
          className="span-6"
          title="Top students"
          subtitle="Highest average grade"
          action={
            <Link to="/students?sort=average_grade&desc=true" className="link-more">
              View all <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          <PeopleList
            ordered
            query={top}
            empty="No graded students yet"
            renderAside={(student, i) => (
              <span className="grade-pill">
                {i === 0 && student.average_grade != null && <Trophy size={13} aria-hidden="true" />}
                {formatGrade(student.average_grade)}
              </span>
            )}
          />
        </Card>

        <Card
          className="span-6"
          title="Recently added"
          subtitle="Newest records in the registry"
          action={
            <Link to="/students?sort=created_at&desc=true" className="link-more">
              View all <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          <PeopleList
            query={recent}
            empty="No students yet"
            renderAside={(student) => <span className="muted-sm">{formatRelative(student.created_at)}</span>}
          />
        </Card>
      </div>
    </>
  )
}
