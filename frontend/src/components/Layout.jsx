import { ChevronRight, GraduationCap, LayoutDashboard, Menu, Moon, Plus, RefreshCw, Search, Sun, Users } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { api } from '../api/client'
import { useData, useQuery, useStudentEditor } from '../context/hooks'
import { StudentEditorProvider } from '../context/StudentEditorProvider'
import { useTheme } from '../lib/theme'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/students', label: 'Students', icon: Users },
]

function pageTitle(pathname) {
  if (pathname.startsWith('/students/')) return 'Student profile'
  if (pathname === '/students') return 'Students'
  if (pathname === '/') return 'Dashboard'
  return 'Not found'
}

function ApiStatus() {
  const health = useQuery('health', api.health)
  const { invalidate } = useData()
  const online = health.data !== undefined && health.status !== 'error'
  const state = health.status === 'loading' ? 'checking' : online ? 'online' : 'offline'

  return (
    <div className="api-status" data-state={state}>
      <p className="api-status__title">
        <span className="api-status__dot" aria-hidden="true" />
        {state === 'checking' ? 'Connecting to API…' : online ? 'API connected' : 'API offline'}
      </p>
      {state === 'offline' ? (
        <>
          <p className="api-status__text">Start the backend from the backend folder:</p>
          <code className="api-status__code">uvicorn app.main:app --reload</code>
        </>
      ) : (
        <p className="api-status__text">{online ? `Student Management API v${health.data?.version ?? '—'}` : 'Checking the backend…'}</p>
      )}
      {state === 'offline' && (
        <button type="button" className="btn btn--secondary btn--sm btn--block" onClick={invalidate}>
          <RefreshCw size={14} aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  )
}

function Sidebar({ open, onNavigate }) {
  const stats = useQuery('stats', api.stats)
  const total = stats.data?.total_students

  return (
    <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true">
          <GraduationCap size={20} />
        </span>
        <span className="brand__text">
          <span className="brand__name">Campus</span>
          <span className="brand__tag">Student Management</span>
        </span>
      </div>

      <nav className="nav">
        <p className="nav__heading">Menu</p>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="nav__link" onClick={onNavigate}>
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
            {to === '/students' && total != null && <span className="nav__count">{total}</span>}
          </NavLink>
        ))}
      </nav>

      <ApiStatus />
    </aside>
  )
}

function Topbar({ onMenu }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { openCreate } = useStudentEditor()
  const { theme, toggle } = useTheme()
  const [query, setQuery] = useState('')

  function handleSearch(e) {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/students?q=${encodeURIComponent(q)}` : '/students')
    setQuery('')
  }

  return (
    <header className="topbar">
      <button type="button" className="icon-btn topbar__menu" onClick={onMenu} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      <nav className="crumbs" aria-label="Breadcrumb">
        <span className="crumbs__root">Campus</span>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">{pageTitle(pathname)}</span>
      </nav>
      <div className="topbar__spacer" />
      {pathname !== '/students' && (
        <form className="search topbar__search" role="search" onSubmit={handleSearch}>
          <Search size={16} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Search students…"
            aria-label="Search students"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
      )}
      <button
        type="button"
        className="icon-btn"
        onClick={toggle}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button type="button" className="btn btn--primary" onClick={openCreate}>
        <Plus size={16} aria-hidden="true" />
        <span className="btn__label-responsive">Add student</span>
      </button>
    </header>
  )
}

export function Layout() {
  // The mobile menu stays open only for the page it was opened on, so any navigation closes it.
  const { pathname } = useLocation()
  const [navOpenOn, setNavOpenOn] = useState(null)
  const navOpen = navOpenOn === pathname
  const setNavOpen = (open) => setNavOpenOn(open ? pathname : null)

  return (
    <StudentEditorProvider>
      {/* HashRouter owns the URL hash, so the skip link moves focus by hand instead of following href. */}
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <div className="app">
        <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
        {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <div className="main">
          <Topbar onMenu={() => setNavOpen(true)} />
          <main className="content" id="main" tabIndex={-1}>
            <Outlet />
          </main>
        </div>
      </div>
    </StudentEditorProvider>
  )
}
