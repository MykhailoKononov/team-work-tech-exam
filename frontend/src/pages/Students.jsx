import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Search,
  SearchX,
  Trash2,
  TriangleAlert,
  UserPlus,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import { Avatar, Card, EmptyState, GradeBadge, Meter, PageHeader, Skeleton } from '../components/ui'
import { useData, useQuery, useStudentEditor, useToast } from '../context/hooks'
import { formatDate, formatGrade } from '../lib/format'
import { GRADE_MAX, GRADE_MIN, SORT_FIELDS, YEARS, fullName, gradeLevel, toCsv } from '../lib/students'

const PAGE_SIZES = [10, 20, 50]
const FILTER_KEYS = ['q', 'group', 'year']
const DEFAULT_SORT = 'last_name'

function SortHeader({ field, label, sort, desc, onSort, className = '' }) {
  const active = sort === field
  const Icon = !active ? ChevronsUpDown : desc ? ArrowDown : ArrowUp
  return (
    <th className={className} aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className={`th-sort${active ? ' is-active' : ''}`} onClick={() => onSort(field)}>
        {label}
        <Icon size={13} aria-hidden="true" />
      </button>
    </th>
  )
}

function TableSkeleton({ rows }) {
  return Array.from({ length: rows }, (_, i) => (
    <tr key={i}>
      <td>
        <div className="student-cell">
          <Skeleton width={36} height={36} radius="50%" />
          <div className="student-cell__text">
            <Skeleton width={140} height={12} />
            <Skeleton width={180} height={10} />
          </div>
        </div>
      </td>
      {[40, 56, 32, 90, 80, 72].map((w, j) => (
        <td key={j} className={j === 0 ? 'col-id' : j === 4 ? 'col-band' : j === 5 ? 'col-added' : undefined}>
          <Skeleton width={w} height={12} />
        </td>
      ))}
      <td />
    </tr>
  ))
}

function pageNumbers(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const sorted = [...new Set([1, count, current - 1, current, current + 1])].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b)
  return sorted.flatMap((p, i) => (i && p - sorted[i - 1] > 1 ? [`gap-${p}`, p] : [p]))
}

export default function Students() {
  const { openCreate, openEdit, confirmDelete } = useStudentEditor()
  const { invalidate } = useData()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const searchRef = useRef(null)
  const [exporting, setExporting] = useState(false)

  const query = params.get('q') ?? ''
  const group = params.get('group') ?? ''
  const year = YEARS.includes(Number(params.get('year'))) ? params.get('year') : ''
  const sort = SORT_FIELDS.includes(params.get('sort')) ? params.get('sort') : DEFAULT_SORT
  const desc = params.get('desc') === 'true'
  const pageSize = PAGE_SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : PAGE_SIZES[0]
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1)

  const update = useCallback(
    (changes, { keepPage = false } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value == null || value === false) next.delete(key)
            else next.set(key, String(value))
          }
          if (!keepPage) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  // The search box updates the URL 300 ms after the last keystroke.
  const [searchText, setSearchText] = useState(query)
  const [syncedQuery, setSyncedQuery] = useState(query)
  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setSearchText(query)
  }
  useEffect(() => {
    if (searchText === query) return
    const timer = setTimeout(() => update({ q: searchText }), 300)
    return () => clearTimeout(timer)
  }, [searchText, query, update])

  const filters = { search: query.trim(), group, year, sort, desc }
  const list = useQuery(JSON.stringify({ ...filters, page, pageSize }), () =>
    api.listStudents({ ...filters, limit: pageSize, offset: (page - 1) * pageSize }),
  )
  const stats = useQuery('stats', api.stats)
  const groupOptions = (stats.data?.by_group ?? []).map((g) => g.group)

  const total = list.data?.total ?? 0
  const items = list.data?.items ?? []
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const start = (page - 1) * pageSize
  const hasFilters = FILTER_KEYS.some((k) => params.get(k))

  // After a delete the last page can become empty: step back to the last page that has rows.
  useEffect(() => {
    if (list.status === 'ready' && total > 0 && page > pageCount) update({ page: pageCount === 1 ? '' : pageCount }, { keepPage: true })
  }, [list.status, total, page, pageCount, update])

  // Press "/" anywhere on the page to jump to search.
  useEffect(() => {
    function onKey(e) {
      const tag = document.activeElement?.tagName
      if (e.key !== '/' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || document.querySelector('dialog[open]')) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function handleSort(field) {
    if (field === sort) update({ desc: !desc })
    else update({ sort: field === DEFAULT_SORT ? '' : field, desc: field === 'average_grade' || field === 'created_at' })
  }

  function clearFilters() {
    setSearchText('')
    update({ q: '', group: '', year: '' })
  }

  async function exportCsv() {
    setExporting(true)
    try {
      const all = await api.listAllStudents({ search: filters.search, group, year, sort, desc })
      const blob = new Blob(['﻿', toCsv(all)], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `students-${new Date().toISOString().slice(0, 10)}.csv`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast({ tone: 'info', title: 'Export ready', description: `${all.length} ${all.length === 1 ? 'student' : 'students'} saved to CSV.` })
    } catch (err) {
      toast({ tone: 'error', title: 'Export failed', description: err.message })
    } finally {
      setExporting(false)
    }
  }

  const totalStudents = stats.data?.total_students
  const showTable = list.status === 'loading' || items.length > 0

  return (
    <>
      <PageHeader
        title="Students"
        description={totalStudents == null ? 'All students in the registry' : `${totalStudents} students in ${groupOptions.length} groups`}
        actions={
          <>
            <button type="button" className="btn btn--secondary" onClick={exportCsv} disabled={exporting || !total}>
              {exporting ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
              Export CSV
            </button>
          </>
        }
      />

      <Card className="table-card">
        <div className="toolbar">
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input
              ref={searchRef}
              className="input"
              type="search"
              placeholder="Search by name or email"
              aria-label="Search students by name or email"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            {!searchText && <kbd className="search__kbd">/</kbd>}
          </label>
          <select className="select select--auto" aria-label="Group" value={group} onChange={(e) => update({ group: e.target.value })}>
            <option value="">All groups</option>
            {group && !groupOptions.includes(group) && <option value={group}>{group}</option>}
            {groupOptions.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select className="select select--auto" aria-label="Year of study" value={year} onChange={(e) => update({ year: e.target.value })}>
            <option value="">All years</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                Year {y}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
              <X size={14} aria-hidden="true" />
              Clear filters
            </button>
          )}
          <span className="toolbar__spacer" />
          {list.status === 'refreshing' && <LoaderCircle size={16} className="spin muted" aria-label="Updating" />}
        </div>

        {list.status === 'error' && !list.data ? (
          <EmptyState
            icon={TriangleAlert}
            title="Couldn’t load students"
            description={list.error?.message}
            action={
              <button type="button" className="btn btn--secondary" onClick={invalidate}>
                <RefreshCw size={16} aria-hidden="true" />
                Try again
              </button>
            }
          />
        ) : !showTable ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="No students match your filters"
              description="Try a different search or clear the filters."
              action={
                <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={UserPlus}
              title="No students yet"
              description="Add the first student to start the registry."
              action={
                <button type="button" className="btn btn--primary" onClick={openCreate}>
                  <UserPlus size={16} aria-hidden="true" />
                  Add student
                </button>
              }
            />
          )
        ) : (
          <>
            <div className={`table-wrap${list.status === 'refreshing' ? ' is-refreshing' : ''}`}>
              <table className="table">
                <thead>
                  <tr>
                    <SortHeader field="last_name" label="Student" sort={sort} desc={desc} onSort={handleSort} />
                    <SortHeader field="id" label="ID" sort={sort} desc={desc} onSort={handleSort} className="col-id" />
                    <SortHeader field="group" label="Group" sort={sort} desc={desc} onSort={handleSort} />
                    <SortHeader field="year" label="Year" sort={sort} desc={desc} onSort={handleSort} className="col-year" />
                    <SortHeader field="average_grade" label="Avg grade" sort={sort} desc={desc} onSort={handleSort} />
                    <th className="col-band">Standing</th>
                    <SortHeader field="created_at" label="Added" sort={sort} desc={desc} onSort={handleSort} className="col-added" />
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.status === 'loading' ? (
                    <TableSkeleton rows={pageSize > 10 ? 10 : pageSize} />
                  ) : (
                    items.map((s) => (
                      <tr key={s.id} className="is-clickable" onClick={() => navigate(`/students/${s.id}`)}>
                        <td>
                          <div className="student-cell">
                            <Avatar student={s} />
                            <div className="student-cell__text">
                              <Link to={`/students/${s.id}`} className="student-cell__name" onClick={(e) => e.stopPropagation()}>
                                {fullName(s)}
                              </Link>
                              <span className="student-cell__email">{s.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="col-id mono muted">#{s.id}</td>
                        <td>
                          <span className="group-chip">{s.group}</span>
                        </td>
                        <td className="col-year">{s.year}</td>
                        <td>
                          <span className="grade-cell">
                            <span className="grade-cell__value">{formatGrade(s.average_grade)}</span>
                            <Meter
                              size="sm"
                              value={s.average_grade}
                              min={GRADE_MIN}
                              max={GRADE_MAX}
                              level={gradeLevel(s.average_grade)}
                              label={`Average grade ${formatGrade(s.average_grade)} of ${GRADE_MAX.toFixed(2)}`}
                            />
                          </span>
                        </td>
                        <td className="col-band">
                          <GradeBadge grade={s.average_grade} />
                        </td>
                        <td className="col-added muted">{formatDate(s.created_at)}</td>
                        <td className="row-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn icon-btn--sm"
                            onClick={() => openEdit(s)}
                            aria-label={`Edit ${fullName(s)}`}
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn--sm icon-btn--danger"
                            onClick={() => confirmDelete(s)}
                            aria-label={`Delete ${fullName(s)}`}
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {list.data && (
              <footer className="pagination">
                <span className="pagination__summary">
                  Showing <strong>{Math.min(start + 1, total)}</strong>–<strong>{Math.min(start + items.length, total)}</strong> of{' '}
                  <strong>{total}</strong>
                </span>
                <div className="pagination__controls">
                  <label className="pagination__size">
                    Rows
                    <select className="select select--sm" value={pageSize} onChange={(e) => update({ size: e.target.value })}>
                      {PAGE_SIZES.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <nav className="pagination__pages" aria-label="Pagination">
                    <button
                      type="button"
                      className="page-btn"
                      onClick={() => update({ page: page - 1 === 1 ? '' : page - 1 }, { keepPage: true })}
                      disabled={page <= 1}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    {pageNumbers(page, pageCount).map((p) =>
                      typeof p === 'number' ? (
                        <button
                          key={p}
                          type="button"
                          className="page-btn"
                          aria-current={p === page ? 'page' : undefined}
                          onClick={() => update({ page: p === 1 ? '' : p }, { keepPage: true })}
                        >
                          {p}
                        </button>
                      ) : (
                        <span key={p} className="page-gap" aria-hidden="true">
                          …
                        </span>
                      ),
                    )}
                    <button
                      type="button"
                      className="page-btn"
                      onClick={() => update({ page: page + 1 }, { keepPage: true })}
                      disabled={page >= pageCount}
                      aria-label="Next page"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </nav>
                </div>
              </footer>
            )}
          </>
        )}
      </Card>
    </>
  )
}
