import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Theme } from '../hooks/useTheme'
import { VIEW_META, VIEW_ORDER } from '../lib/navigation'
import type { View } from '../types'
import { Icon } from './Icons'
import type { IconName } from './Icons'

const VIEW_ICONS: Record<View, IconName> = {
  dashboard: 'dashboard',
  applications: 'briefcase',
  interviews: 'calendar',
  contacts: 'users',
  offers: 'trophy',
}

const VIEW_LABELS: Record<View, string> = {
  dashboard: 'Dashboard',
  applications: 'Applications',
  interviews: 'Interviews',
  contacts: 'Contacts',
  offers: 'Offers',
}

interface LayoutProps {
  view: View
  onNavigate: (view: View) => void
  theme: Theme
  onToggleTheme: () => void
  onNewApplication: () => void
  onResetData: () => Promise<void>
  resetting: boolean
  onDeleteData: () => Promise<void>
  deleting: boolean
  applicationCount: number
  upcomingCount: number
  offerCount: number
  contactCount: number
  children: ReactNode
}

export function Layout({
  view,
  onNavigate,
  theme,
  onToggleTheme,
  onNewApplication,
  onResetData,
  resetting,
  onDeleteData,
  deleting,
  applicationCount,
  upcomingCount,
  offerCount,
  contactCount,
  children,
}: LayoutProps) {
  const [confirmingAction, setConfirmingAction] = useState<
    'reset' | 'delete' | null
  >(null)

  const counts: Partial<Record<View, number>> = {
    applications: applicationCount,
    interviews: upcomingCount,
    offers: offerCount,
    contacts: contactCount,
  }

  const nextThemeLabel = theme === 'dark' ? 'light' : 'dark'
  const meta = VIEW_META[view]

  const handleReset = async () => {
    setConfirmingAction(null)
    await onResetData()
  }

  const handleDelete = async () => {
    setConfirmingAction(null)
    await onDeleteData()
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark">
              <Icon name="briefcase" size={20} />
            </span>
            <span>
              <span className="brand-name">JobTrack</span>
              <span className="brand-sub">Application CRM</span>
            </span>
          </div>

          <nav className="nav" aria-label="Primary">
            <span className="nav-label">Workspace</span>
            {VIEW_ORDER.map((item) => (
              <button
                key={item}
                type="button"
                className={`nav-item${view === item ? ' is-active' : ''}`}
                onClick={() => onNavigate(item)}
                aria-current={view === item ? 'page' : undefined}
              >
                <Icon name={VIEW_ICONS[item]} size={19} />
                <span>{VIEW_LABELS[item]}</span>
                {counts[item] ? (
                  <span className="nav-count">{counts[item]}</span>
                ) : null}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            {confirmingAction ? (
              <div className="reset-confirm">
                <p>
                  {confirmingAction === 'delete'
                    ? 'Delete all data? Every application, interview, and offer will be removed.'
                    : 'Restore the demo data? Your local changes will be lost.'}
                </p>
                <div className="reset-confirm-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmingAction(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() =>
                      void (confirmingAction === 'delete'
                        ? handleDelete()
                        : handleReset())
                    }
                  >
                    {confirmingAction === 'delete' ? 'Delete' : 'Reset'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="sidebar-reset sidebar-reset--danger"
                  onClick={() => setConfirmingAction('delete')}
                  disabled={deleting || resetting}
                >
                  <Icon name="trash" size={15} />
                  {deleting ? 'Deleting…' : 'Delete demo data'}
                </button>
                <button
                  type="button"
                  className="sidebar-reset"
                  onClick={() => setConfirmingAction('reset')}
                  disabled={resetting || deleting}
                >
                  <Icon name="refresh" size={15} />
                  {resetting ? 'Restoring…' : 'Reset demo data'}
                </button>
              </>
            )}
          </div>
        </aside>

        <div className="app-main">
          <header className="topbar">
            <div className="topbar-brand">
              <span className="brand-mark brand-mark--sm">
                <Icon name="briefcase" size={17} />
              </span>
              <span className="brand-name">JobTrack</span>
            </div>

            <div className="topbar-heading">
              <h1 className="topbar-title">{meta.title}</h1>
              <p className="topbar-sub">{meta.subtitle}</p>
            </div>

            <div className="topbar-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={onToggleTheme}
                aria-label={`Switch to ${nextThemeLabel} mode`}
                title={`Switch to ${nextThemeLabel} mode`}
              >
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onNewApplication}
                aria-label="New application"
              >
                <Icon name="plus" size={16} />
                <span className="new-app-label">New application</span>
              </button>
            </div>
          </header>

          <main className="page" id="main-content">
            {children}
          </main>
        </div>
      </div>

      <nav className="mobile-nav" aria-label="Primary mobile">
        {VIEW_ORDER.map((item) => (
          <button
            key={item}
            type="button"
            className={view === item ? 'is-active' : ''}
            onClick={() => onNavigate(item)}
            aria-current={view === item ? 'page' : undefined}
          >
            <Icon name={VIEW_ICONS[item]} size={19} />
            <span>{VIEW_LABELS[item]}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
