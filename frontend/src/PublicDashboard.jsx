import { useEffect, useMemo, useState } from 'react'
import {
  getPublicContent,
  getPublicDashboard,
  getPublicOrganization,
} from './api.js'

const emptyFilters = {
  q: '',
  organizationId: '',
  category: '',
  startFrom: '',
  startTo: '',
}

function isoDateLocal(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatBadgeDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()
}

function formatShortDate(value) {
  if (!value) return 'Not provided'
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime(value) {
  if (!value) return ''
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'Not provided'
}

function initialOf(name) {
  return (name || '?').trim().charAt(0).toUpperCase() || '?'
}

function EventCard({ item, onOpen }) {
  return (
    <article
      className="card card-interactive"
      onClick={() => onOpen('events', item.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen('events', item.id)
        }
      }}
    >
      <div className="cover-placeholder">
        {item.category || 'Campus Event'}
      </div>
      <div className="event-card-content">
        <div className="event-card-date-row">
          <span className="badge badge-amber">{formatBadgeDate(item.start)}</span>
          <span className="event-time">{formatTime(item.start)}</span>
          {item.cancelled && <span className="badge badge-cancelled">Cancelled</span>}
        </div>
        <h3 className="event-card-title">{item.title}</h3>
        <p className="event-card-sub">
          {item.source} · {item.venue}
        </p>
      </div>
    </article>
  )
}

function AnnouncementCard({ item, onOpen }) {
  return (
    <article
      className="card card-interactive"
      onClick={() => onOpen('announcements', item.id)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen('announcements', item.id)
        }
      }}
    >
      <div className="card-body">
        <div className="announcement-card-meta">
          <span className="club-avatar" aria-hidden="true">{initialOf(item.source)}</span>
          <div>
            <div className="announcement-club">{item.source}</div>
            <div className="announcement-date">
              Posted {formatShortDate(item.publishedAt || item.updatedAt)}
            </div>
          </div>
        </div>
        <h3 className="announcement-title">{item.title}</h3>
        <p className="announcement-preview">{item.body}</p>
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontSize: 13, fontWeight: 600 }}
            onClick={(e) => e.stopPropagation()}
          >
            Official link ↗
          </a>
        )}
      </div>
    </article>
  )
}

function NoticeCard({ item, onOpen }) {
  return (
    <button type="button" className="notice-card" onClick={() => onOpen('notices', item.id)}>
      <div className="notice-card-title">{item.venueName} · {item.noticeType}</div>
      <div className="notice-card-meta">
        Affected {formatShortDate(item.affectedStart)} – {formatShortDate(item.affectedEnd)} · Updated {formatShortDate(item.updatedAt)} · Info only, not a booking
      </div>
    </button>
  )
}

export default function PublicDashboard({ user, onLogin }) {
  const [tab, setTab] = useState('home')
  const [updatesView, setUpdatesView] = useState('announcements')
  const [clubTab, setClubTab] = useState('events')
  const [quickWhen, setQuickWhen] = useState('upcoming')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState(emptyFilters)
  const [applied, setApplied] = useState(emptyFilters)
  const [data, setData] = useState({ organizations: [], events: [], announcements: [], notices: [] })
  const [options, setOptions] = useState({
    organizations: [],
    categories: [],
    eventCategories: [],
    announcementCategories: [],
  })
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getPublicDashboard()
      .then((result) => {
        const eventCategories = [...new Set(result.events.map((item) => item.category))].filter(Boolean).sort()
        const announcementCategories = [...new Set(result.announcements.map((item) => item.category))].filter(Boolean).sort()
        setOptions({
          organizations: result.organizations,
          eventCategories,
          announcementCategories,
          categories: [...new Set([...eventCategories, ...announcementCategories])].sort(),
        })
      })
      .catch((err) => setError(err.message))
  }, [])

  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    getPublicDashboard(applied)
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [applied])
  /* oxlint-enable react/set-state-in-effect */

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (applied.organizationId) count += 1
    if (applied.category) count += 1
    if (applied.startFrom || applied.startTo) count += 1
    return count
  }, [applied])

  const hasAnyQuery = Boolean(applied.q || activeFilterCount > 0)

  function applyQuickWhen(mode) {
    setQuickWhen(mode)
    const today = new Date()
    if (mode === 'upcoming') {
      const next = { ...filters, startFrom: '', startTo: '' }
      setFilters(next)
      setApplied(next)
      return
    }
    if (mode === 'today') {
      const day = isoDateLocal(today)
      const next = { ...filters, startFrom: day, startTo: day }
      setFilters(next)
      setApplied(next)
      return
    }
    if (mode === 'week') {
      const end = new Date(today)
      end.setDate(end.getDate() + 7)
      const next = { ...filters, startFrom: isoDateLocal(today), startTo: isoDateLocal(end) }
      setFilters(next)
      setApplied(next)
    }
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    setSelected(null)
    setApplied(filters)
  }

  function clearFilters() {
    setFilters(emptyFilters)
    setApplied(emptyFilters)
    setQuickWhen('upcoming')
    setError('')
  }

  async function openContent(type, id) {
    setError('')
    try {
      const result = await getPublicContent(type, id)
      setSelected({ type, record: result[type.replace(/s$/, '')] })
    } catch (err) {
      setError(err.message)
    }
  }

  async function openOrganization(id) {
    if (!id) return
    setError('')
    try {
      const result = await getPublicOrganization(id)
      setClubTab('events')
      setSelected({ type: 'organizations', record: result.organization })
    } catch (err) {
      setError(err.message)
    }
  }

  function switchTab(nextTab) {
    setSelected(null)
    setTab(nextTab)
  }

  const totalMatches = data.events.length + data.announcements.length + data.notices.length

  const matchingEventNotice = useMemo(() => {
    if (selected?.type !== 'events' || !selected.record.venue) return null
    const venueLower = selected.record.venue.toLowerCase()
    return data.notices.find((n) => venueLower.includes(n.venueName.toLowerCase()) || n.venueName.toLowerCase().includes(venueLower)) || null
  }, [selected, data.notices])

  const clubEvents = useMemo(() => {
    if (selected?.type !== 'organizations') return []
    return data.events.filter((e) => e.organizationId === selected.record.id)
  }, [selected, data.events])

  const clubAnnouncements = useMemo(() => {
    if (selected?.type !== 'organizations') return []
    return data.announcements.filter((a) => a.organizationId === selected.record.id)
  }, [selected, data.announcements])

  const mobileDetailTitle = selected
    ? selected.type === 'events'
      ? 'Event'
      : selected.type === 'announcements'
        ? 'Announcement'
        : selected.type === 'notices'
          ? 'Venue notice'
          : selected.record.name
    : null

  return (
    <div className="pub-shell">
      {/* Desktop Header */}
      <header className="pub-header-desktop">
        <div className="pub-header-inner">
          <button type="button" className="brand-mark" onClick={() => switchTab('home')}>
            Ganap<span className="brand-dot">.</span>
          </button>

          <nav className="pill-nav" aria-label="Public navigation">
            {[
              ['home', 'Home'],
              ['events', 'Events'],
              ['updates', 'Updates'],
              ['clubs', 'Clubs'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`pill-tab${tab === key && !selected ? ' is-active' : ''}`}
                onClick={() => switchTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          <form className="pub-search-inline" onSubmit={handleSearchSubmit}>
            <input
              aria-label="Search campus activity"
              className="pub-search-input"
              placeholder="Search events, clubs, notices..."
              value={filters.q}
              onChange={(e) => setFilters((cur) => ({ ...cur, q: e.target.value }))}
            />
          </form>

          <button type="button" className="btn btn-secondary" onClick={onLogin}>
            {user ? 'Workspace' : 'Officer / OSAS login'}
          </button>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="pub-header-mobile">
        {selected ? (
          <div className="pub-mobile-back">
            <button
              type="button"
              className="pub-back-btn"
              aria-label="Back"
              onClick={() => setSelected(null)}
            >
              ←
            </button>
            <strong style={{ fontSize: 17 }}>{mobileDetailTitle}</strong>
          </div>
        ) : (
          <>
            <button type="button" className="brand-mark brand-mark--light" onClick={() => switchTab('home')}>
              Ganap<span className="brand-dot">.</span>
            </button>
            <button type="button" className="pub-mobile-action" onClick={onLogin}>
              {user ? 'Workspace' : 'Log in'}
            </button>
          </>
        )}
      </header>

      {/* Mobile Search Bar (shown on Home, Updates, Clubs so keyword search works on phone widths) */}
      {!selected && tab !== 'events' && (
        <form className="pub-mobile-search" onSubmit={handleSearchSubmit}>
          <input
            aria-label="Search campus activity on mobile"
            className="pub-search-input"
            placeholder="Search events, announcements, notices..."
            value={filters.q}
            onChange={(e) => setFilters((cur) => ({ ...cur, q: e.target.value }))}
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>
      )}

      <main className="pub-main">
        {error && <div className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
        {loading && <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Loading dashboard...</p>}

        {selected ? (
          <div className="detail-container">
            <div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(null)}>
                ← Back
              </button>
            </div>

            {selected.type === 'events' && (
              <>
                <div className="cover-placeholder cover-placeholder--tall">
                  {selected.record.category || 'Campus Event'}
                </div>

                <div>
                  <div className="event-card-date-row">
                    <span className="badge badge-amber">{formatBadgeDate(selected.record.start)}</span>
                    <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{selected.record.category}</span>
                    {selected.record.cancelled && <span className="badge badge-cancelled">Cancelled</span>}
                  </div>
                  <h1 style={{ fontSize: 28, marginTop: 6 }}>{selected.record.title}</h1>
                </div>

                <div className="detail-club-row">
                  <div className="detail-club-info">
                    <span className="club-avatar">{initialOf(selected.record.source)}</span>
                    <strong>{selected.record.source}</strong>
                  </div>
                  {selected.record.organizationId && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => openOrganization(selected.record.organizationId)}
                    >
                      Profile ›
                    </button>
                  )}
                </div>

                <div className="info-box">
                  <div>
                    <div className="info-label">When</div>
                    <div className="info-value">
                      {formatDateTime(selected.record.start)} – {formatDateTime(selected.record.end)}
                    </div>
                  </div>
                  <div>
                    <div className="info-label">Where</div>
                    <div className="info-value">{selected.record.venue}</div>
                  </div>
                </div>

                {matchingEventNotice && (
                  <NoticeCard item={matchingEventNotice} onOpen={openContent} />
                )}

                <p style={{ whiteSpace: 'pre-wrap' }}>{selected.record.description}</p>

                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Source: {selected.record.source} · Last updated: {formatDateTime(selected.record.updatedAt)}
                </p>

                {selected.record.link && (
                  <a
                    className="btn btn-amber btn-full"
                    href={selected.record.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open official link ↗
                  </a>
                )}
              </>
            )}

            {selected.type === 'announcements' && (
              <>
                <div>
                  <div className="event-card-date-row">
                    <span className="badge badge-amber">{selected.record.category}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Published {formatShortDate(selected.record.publishedAt)}
                    </span>
                  </div>
                  <h1 style={{ fontSize: 28, marginTop: 6 }}>{selected.record.title}</h1>
                </div>

                <div className="detail-club-row">
                  <div className="detail-club-info">
                    <span className="club-avatar">{initialOf(selected.record.source)}</span>
                    <strong>{selected.record.source}</strong>
                  </div>
                  {selected.record.organizationId && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => openOrganization(selected.record.organizationId)}
                    >
                      Profile ›
                    </button>
                  )}
                </div>

                <div className="info-box">
                  <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-h)' }}>{selected.record.body}</p>
                  {selected.record.expiryDate && (
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Visible until: {formatShortDate(selected.record.expiryDate)}
                    </p>
                  )}
                </div>

                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Source: {selected.record.source} · Last updated: {formatDateTime(selected.record.updatedAt)}
                </p>

                {selected.record.link && (
                  <a
                    className="btn btn-amber btn-full"
                    href={selected.record.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open official link ↗
                  </a>
                )}
              </>
            )}

            {selected.type === 'notices' && (
              <>
                <div className="alert alert-amber">
                  <strong>{selected.record.venueName} · {selected.record.noticeType}</strong>
                  <p style={{ fontSize: 13, marginTop: 4 }}>
                    Informational notice only. Does not create a venue booking.
                  </p>
                </div>

                <div className="info-box">
                  <div>
                    <div className="info-label">Affected period</div>
                    <div className="info-value">
                      {formatDateTime(selected.record.affectedStart)} – {formatDateTime(selected.record.affectedEnd)}
                    </div>
                  </div>
                  <div>
                    <div className="info-label">Details</div>
                    <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-h)' }}>{selected.record.details}</p>
                  </div>
                </div>

                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Source: OSAS · Last updated: {formatDateTime(selected.record.updatedAt)}
                </p>
              </>
            )}

            {selected.type === 'organizations' && (
              <>
                <div className="cover-placeholder cover-placeholder--tall">
                  {selected.record.name}
                </div>

                <div className="detail-club-info">
                  <span className="club-avatar club-avatar--lg">{initialOf(selected.record.name)}</span>
                  <div>
                    <h1 style={{ fontSize: 26 }}>{selected.record.name}</h1>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Last updated: {formatDateTime(selected.record.updatedAt)}
                    </p>
                  </div>
                </div>

                <p>{selected.record.description || 'No description provided.'}</p>

                <div>
                  <h2 style={{ fontSize: 17, marginBottom: 10 }}>Official links</h2>
                  {selected.record.links.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No official links yet.</p>
                  ) : (
                    <div className="official-links-list">
                      {selected.record.links.map((link) => (
                        <a
                          key={`${link.label}-${link.url}`}
                          className="official-link-item"
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>{link.label}</span>
                          <span>↗</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pill-nav">
                  <button
                    type="button"
                    className={`pill-tab${clubTab === 'events' ? ' is-active' : ''}`}
                    onClick={() => setClubTab('events')}
                  >
                    Events ({clubEvents.length})
                  </button>
                  <button
                    type="button"
                    className={`pill-tab${clubTab === 'announcements' ? ' is-active' : ''}`}
                    onClick={() => setClubTab('announcements')}
                  >
                    Announcements ({clubAnnouncements.length})
                  </button>
                </div>

                {clubTab === 'events' ? (
                  clubEvents.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No upcoming events for this organization.</p>
                  ) : (
                    <div className="cards-grid-2">
                      {clubEvents.map((item) => (
                        <EventCard key={item.id} item={item} onOpen={openContent} />
                      ))}
                    </div>
                  )
                ) : clubAnnouncements.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No current announcements for this organization.</p>
                ) : (
                  <div className="cards-grid-2">
                    {clubAnnouncements.map((item) => (
                      <AnnouncementCard key={item.id} item={item} onOpen={openContent} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <>
            {/* Empty search/filter state */}
            {!loading && hasAnyQuery && totalMatches === 0 && (
              <div className="alert alert-info" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <span>No matching content found for your current search or filters.</span>
                <button type="button" className="btn btn-primary btn-sm" onClick={clearFilters}>
                  Clear search
                </button>
              </div>
            )}

            {/* HOME TAB */}
            {tab === 'home' && (
              <div className="home-grid">
                <div style={{ display: 'grid', gap: 24 }}>
                  <section>
                    <div className="section-head">
                      <h2>Latest announcements</h2>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          setUpdatesView('announcements')
                          switchTab('updates')
                        }}
                      >
                        See all ›
                      </button>
                    </div>
                    {data.announcements.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>No current announcements.</p>
                    ) : (
                      <div className="cards-grid-2">
                        {data.announcements.slice(0, 2).map((item) => (
                          <AnnouncementCard key={item.id} item={item} onOpen={openContent} />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Mobile venue notices banner */}
                  {data.notices.length > 0 && (
                    <div className="mobile-notice-banner">
                      <strong>{data.notices.length} venue notice{data.notices.length === 1 ? '' : 's'} active</strong>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          setUpdatesView('notices')
                          switchTab('updates')
                        }}
                      >
                        View ›
                      </button>
                    </div>
                  )}

                  <section>
                    <div className="section-head">
                      <h2>Upcoming events</h2>
                      <button type="button" className="link-btn" onClick={() => switchTab('events')}>
                        See all ›
                      </button>
                    </div>
                    {data.events.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>No upcoming events.</p>
                    ) : (
                      <div className="cards-grid-3">
                        {data.events.slice(0, 3).map((item) => (
                          <EventCard key={item.id} item={item} onOpen={openContent} />
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Desktop Venue Notices Sidebar */}
                <aside className="home-notices-desktop">
                  <div className="section-head">
                    <h2>Venue notices</h2>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setUpdatesView('notices')
                        switchTab('updates')
                      }}
                    >
                      All notices ›
                    </button>
                  </div>
                  {data.notices.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No active venue notices.</p>
                  ) : (
                    <div className="notices-stack">
                      {data.notices.slice(0, 4).map((item) => (
                        <NoticeCard key={item.id} item={item} onOpen={openContent} />
                      ))}
                    </div>
                  )}
                </aside>
              </div>
            )}

            {/* EVENTS TAB */}
            {tab === 'events' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <form className="toolbar-row" onSubmit={handleSearchSubmit}>
                  <input
                    aria-label="Search events"
                    className="toolbar-search"
                    placeholder="Search events by title, venue, or keyword..."
                    value={filters.q}
                    onChange={(e) => setFilters((cur) => ({ ...cur, q: e.target.value }))}
                  />
                  <button type="submit" className="btn btn-primary">Search</button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setFiltersOpen(true)}
                  >
                    Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
                  </button>
                </form>

                <div className="pill-nav">
                  {[
                    ['upcoming', 'Upcoming'],
                    ['today', 'Today'],
                    ['week', 'This week'],
                  ].map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={`pill-tab${quickWhen === mode ? ' is-active' : ''}`}
                      onClick={() => applyQuickWhen(mode)}
                    >
                      {label}
                    </button>
                  ))}
                  {hasAnyQuery && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                      Clear filters
                    </button>
                  )}
                </div>

                {data.events.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No matching upcoming events.</p>
                ) : (
                  <div className="cards-grid-3">
                    {data.events.map((item) => (
                      <EventCard key={item.id} item={item} onOpen={openContent} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* UPDATES TAB (Announcements + Venue Notices) */}
            {tab === 'updates' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <div className="toolbar-row">
                  <div className="pill-nav">
                    <button
                      type="button"
                      className={`pill-tab${updatesView === 'announcements' ? ' is-active' : ''}`}
                      onClick={() => setUpdatesView('announcements')}
                    >
                      Announcements ({data.announcements.length})
                    </button>
                    <button
                      type="button"
                      className={`pill-tab${updatesView === 'notices' ? ' is-active' : ''}`}
                      onClick={() => setUpdatesView('notices')}
                    >
                      Venue notices ({data.notices.length})
                    </button>
                  </div>
                  {updatesView === 'announcements' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setFiltersOpen(true)}
                      style={{ marginLeft: 'auto' }}
                    >
                      Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
                    </button>
                  )}
                </div>

                {updatesView === 'announcements' ? (
                  data.announcements.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No current announcements.</p>
                  ) : (
                    <div className="cards-grid-2">
                      {data.announcements.map((item) => (
                        <AnnouncementCard key={item.id} item={item} onOpen={openContent} />
                      ))}
                    </div>
                  )
                ) : data.notices.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No active venue notices.</p>
                ) : (
                  <div className="notices-stack">
                    {data.notices.map((item) => (
                      <NoticeCard key={item.id} item={item} onOpen={openContent} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CLUBS TAB */}
            {tab === 'clubs' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h1 style={{ fontSize: 22 }}>Recognized student organizations</h1>
                {data.organizations.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No published organizations yet.</p>
                ) : (
                  <div className="cards-grid-3">
                    {data.organizations.map((org) => (
                      <article
                        key={org.id}
                        className="card card-interactive"
                        onClick={() => openOrganization(org.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            openOrganization(org.id)
                          }
                        }}
                      >
                        <div className="card-body" style={{ display: 'grid', gap: 10 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span className="club-avatar">{initialOf(org.name)}</span>
                            <h3 style={{ fontSize: 16 }}>{org.name}</h3>
                          </div>
                          <p style={{ fontSize: 13, color: 'var(--text)' }}>
                            {org.description || 'View club details and official links.'}
                          </p>
                          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--navy)' }}>
                            {org.links.length} official link{org.links.length === 1 ? '' : 's'} ›
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Filters Modal */}
      {filtersOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="filters-title">
          <div className="modal-panel">
            <div className="modal-head">
              <h2 id="filters-title" style={{ fontSize: 18 }}>Filters</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFiltersOpen(false)}>
                Close
              </button>
            </div>

            <div className="form-group">
              <label>Category</label>
              <div className="pill-nav">
                <button
                  type="button"
                  className={`pill-tab${!filters.category ? ' is-active' : ''}`}
                  onClick={() => setFilters((cur) => ({ ...cur, category: '' }))}
                >
                  All
                </button>
                {(tab === 'events'
                  ? (options.eventCategories.length ? options.eventCategories : options.categories)
                  : (options.announcementCategories.length ? options.announcementCategories : options.categories)
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`pill-tab${filters.category === cat ? ' is-active' : ''}`}
                    onClick={() => setFilters((cur) => ({ ...cur, category: cat }))}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="filter-org">Organization</label>
              <select
                id="filter-org"
                className="form-control"
                value={filters.organizationId}
                onChange={(e) => setFilters((cur) => ({ ...cur, organizationId: e.target.value }))}
              >
                <option value="">All clubs</option>
                {options.organizations.map((org) => (
                  <option key={org.id} value={org.id}>{org.name}</option>
                ))}
              </select>
            </div>

            {tab === 'events' && (
              <div className="form-grid-2">
                <div className="form-group">
                  <label htmlFor="filter-from">Event from</label>
                  <input
                    id="filter-from"
                    type="date"
                    className="form-control"
                    value={filters.startFrom}
                    onChange={(e) => {
                      setQuickWhen('custom')
                      setFilters((cur) => ({ ...cur, startFrom: e.target.value }))
                    }}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="filter-to">Event to</label>
                  <input
                    id="filter-to"
                    type="date"
                    className="form-control"
                    value={filters.startTo}
                    onChange={(e) => {
                      setQuickWhen('custom')
                      setFilters((cur) => ({ ...cur, startTo: e.target.value }))
                    }}
                  />
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  clearFilters()
                  setFiltersOpen(false)
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setApplied(filters)
                  setFiltersOpen(false)
                }}
              >
                Apply filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="pub-bottom-nav" aria-label="Mobile navigation">
        {[
          ['home', 'Home', '🏠'],
          ['events', 'Events', '📅'],
          ['updates', 'Updates', '🔔'],
          ['clubs', 'Clubs', '👥'],
        ].map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            className={`pub-bottom-btn${tab === key && !selected ? ' is-active' : ''}`}
            onClick={() => switchTab(key)}
          >
            <span aria-hidden="true">{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
