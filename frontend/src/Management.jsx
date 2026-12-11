import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createOrganization,
  createUser,
  deleteOrganization,
  deleteUser,
  getContent,
  getManagement,
  getOrganizations,
  getUsers,
  logout,
  updateContentStatus,
  updateOrganizationName,
  updateOrganizationProfile,
  updateOrganizationStatus,
  updateUser,
} from './api.js'
import { statusText } from './status.js'
import { isHttpUrl } from './url.js'
import ContentManagement from './ContentManagement.jsx'

function emptyLink() {
  return { label: '', url: '' }
}

export default function Management({ user, onLogout, onViewPublic }) {
  const isAdmin = user.role === 'osas'
  const [section, setSection] = useState(isAdmin ? 'overview' : 'content')
  const [details, setDetails] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [officers, setOfficers] = useState([])
  const [allEvents, setAllEvents] = useState([])
  const [allAnnouncements, setAllAnnouncements] = useState([])
  const [allNotices, setAllNotices] = useState([])
  const [modFilter, setModFilter] = useState('pending')
  const [reviewItem, setReviewItem] = useState(null)

  const [newOrganization, setNewOrganization] = useState('')
  const [editingOrgId, setEditingOrgId] = useState(null)
  const [editingOrgName, setEditingOrgName] = useState('')
  const [newOfficer, setNewOfficer] = useState({ email: '', password: '', organizationId: '' })
  const [description, setDescription] = useState('')
  const [links, setLinks] = useState([emptyLink()])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [attempt, setAttempt] = useState(0)

  const loadOsasData = useCallback(async () => {
    const [orgRes, userRes, eventRes, annRes, noticeRes] = await Promise.all([
      getOrganizations(),
      getUsers(),
      getContent('events'),
      getContent('announcements'),
      getContent('notices'),
    ])
    setOrganizations(orgRes.organizations)
    setOfficers(userRes.users)
    setAllEvents(eventRes.events)
    setAllAnnouncements(annRes.announcements)
    setAllNotices(noticeRes.notices)
  }, [])

  useEffect(() => {
    let active = true
    getManagement()
      .then((data) => {
        if (!active) return
        setDetails(data)
        if (data.role === 'officer' && data.organization) {
          setDescription(data.organization.description || '')
          setLinks(
            data.organization.links?.length
              ? data.organization.links.map((l) => ({ label: l.label, url: l.url }))
              : [emptyLink()],
          )
        }
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 401) {
          onLogout()
          return
        }
        setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [attempt, onLogout])

  useEffect(() => {
    if (!isAdmin) return undefined
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect
    loadOsasData().catch((err) => {
      if (active) setActionError(err.message)
    })
    return () => {
      active = false
    }
  }, [isAdmin, loadOsasData, attempt])

  const orgNameById = useMemo(() => {
    const map = {}
    organizations.forEach((o) => {
      map[o.id] = o.name
    })
    return map
  }, [organizations])

  const moderationQueue = useMemo(() => {
    const items = [
      ...allEvents.map((e) => ({
        id: e.id,
        type: 'events',
        label: 'Event',
        title: e.title,
        club: orgNameById[e.organizationId] || 'Club',
        status: e.status,
        body: e.description,
        link: e.link,
      })),
      ...allAnnouncements.map((a) => ({
        id: a.id,
        type: 'announcements',
        label: 'Announcement',
        title: a.title,
        club: orgNameById[a.organizationId] || 'Club',
        status: a.status,
        body: a.body,
        link: a.link,
      })),
      ...organizations.map((o) => ({
        id: o.id,
        type: 'organizations',
        label: 'Club profile',
        title: o.name,
        club: o.name,
        status: o.status,
        body: '',
        link: '',
      })),
    ]
    return items
  }, [allEvents, allAnnouncements, organizations, orgNameById])

  const pendingItems = useMemo(
    () => moderationQueue.filter((item) => item.status === 'pending'),
    [moderationQueue],
  )

  const filteredModeration = useMemo(() => {
    if (modFilter === 'all') return moderationQueue
    return moderationQueue.filter((item) => item.status === modFilter)
  }, [moderationQueue, modFilter])

  async function handleCreateOrganization(event) {
    event.preventDefault()
    const name = newOrganization.trim()
    if (!name) {
      setActionError('Organization name is required.')
      return
    }
    setActionError('')
    try {
      await createOrganization(name)
      setNewOrganization('')
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleOfficerChange(id, patch) {
    setActionError('')
    try {
      await updateUser(id, patch)
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleCreateOfficer(event) {
    event.preventDefault()
    setActionError('')
    setSaveMessage('')
    try {
      await createUser({
        email: newOfficer.email.trim(),
        password: newOfficer.password,
        organizationId: newOfficer.organizationId || null,
      })
      setNewOfficer({ email: '', password: '', organizationId: '' })
      setSaveMessage('Officer account created.')
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleDeleteOfficer(officer) {
    if (!window.confirm(`Delete officer account "${officer.email}"?`)) {
      return
    }
    setActionError('')
    setSaveMessage('')
    try {
      await deleteUser(officer.id)
      setSaveMessage(`Deleted officer "${officer.email}".`)
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleRenameOrganization(id) {
    const name = editingOrgName.trim()
    if (!name) {
      setActionError('Organization name is required.')
      return
    }
    setActionError('')
    setSaveMessage('')
    try {
      await updateOrganizationName(id, name)
      setEditingOrgId(null)
      setEditingOrgName('')
      setSaveMessage('Organization renamed.')
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleDeleteOrganization(org) {
    const confirmed = window.confirm(
      `Delete organization "${org.name}"? Its events and announcements will be deleted too. This cannot be undone.`,
    )
    if (!confirmed) {
      return
    }
    setActionError('')
    setSaveMessage('')
    try {
      const result = await deleteOrganization(org.id)
      setSaveMessage(
        `Deleted organization "${org.name}" with ${result.events ?? 0} event(s) and ${result.announcements ?? 0} announcement(s).`,
      )
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleModerationStatus(item, status) {
    setActionError('')
    setSaveMessage('')
    try {
      if (item.type === 'organizations') {
        await updateOrganizationStatus(item.id, status)
      } else {
        await updateContentStatus(item.type, item.id, status)
      }
      setReviewItem(null)
      setSaveMessage(`Updated "${item.title}" to ${statusText[status] || status}.`)
      await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleOrgStatusChange(id, status) {
    setActionError('')
    setSaveMessage('')
    try {
      const data = await updateOrganizationStatus(id, status)
      setDetails((cur) =>
        cur?.organization?.id === id ? { ...cur, organization: data.organization } : cur,
      )
      setSaveMessage(`Status changed to ${statusText[status] || status}.`)
      if (isAdmin) await loadOsasData()
    } catch (err) {
      setActionError(err.message)
    }
  }

  function handleLinkChange(index, field, value) {
    setLinks((cur) => cur.map((link, pos) => (pos === index ? { ...link, [field]: value } : link)))
  }

  async function handleProfileSave(event) {
    event.preventDefault()
    setActionError('')
    setSaveMessage('')

    const cleanedLinks = links
      .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
      .filter((link) => link.label || link.url)

    const invalidLink = cleanedLinks.some((link) => !link.label || !link.url || !isHttpUrl(link.url))
    if (invalidLink) {
      setActionError('Every link needs a label and a valid HTTP or HTTPS URL.')
      return
    }

    try {
      const data = await updateOrganizationProfile(details.organization.id, {
        description: description.trim(),
        links: cleanedLinks,
      })
      setDetails((cur) =>
        cur?.organization?.id === details.organization.id
          ? { ...cur, organization: data.organization }
          : cur,
      )
      setLinks(cleanedLinks.length ? cleanedLinks : [emptyLink()])
      setSaveMessage(
        data.organization.status === 'pending'
          ? 'Profile saved and submitted for approval.'
          : 'Profile saved.',
      )
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function handleLogout() {
    try {
      await logout()
    } catch (err) {
      if (err.status !== 401) setError(err.message)
    }
    onLogout()
  }

  const navItems = isAdmin
    ? [
        ['overview', 'Overview'],
        ['officers', 'Officers'],
        ['notices', 'Venue notices'],
        ['moderation', 'Moderation'],
        ['organizations', 'Organizations'],
      ]
    : [
        ['content', 'Content'],
        ['profile', 'Club profile'],
      ]

  const activeOfficersCount = officers.filter((o) => o.active).length
  const activeNoticesCount = allNotices.filter((n) => n.status === 'published').length

  return (
    <div className="ws-shell">
      <aside className="ws-sidebar">
        <div>
          <span className="brand-mark">
            Ganap<span className="brand-dot">.</span>
          </span>
          <div className="ws-role-meta">
            {isAdmin ? 'OSAS admin' : `${details?.organization?.name || 'Unassigned'} · Officer`}
          </div>
        </div>

        <nav className="ws-nav" aria-label="Workspace navigation">
          {navItems.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ws-nav-btn${section === key ? ' is-active' : ''}`}
              onClick={() => {
                setActionError('')
                setSaveMessage('')
                setSection(key)
              }}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="ws-sidebar-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onViewPublic}>
            Public hub
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="ws-main">
        {loading && <p style={{ color: 'var(--text-muted)' }}>Loading workspace...</p>}

        {!loading && error && (
          <div className="alert alert-error" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAttempt((v) => v + 1)}>
              Try again
            </button>
          </div>
        )}

        {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
        {saveMessage && <div className="alert alert-info" role="status">{saveMessage}</div>}

        {!loading && !error && details && (
          <>
            {/* OFFICER: CONTENT */}
            {!isAdmin && section === 'content' && (
              <ContentManagement
                user={user}
                organizations={
                  details.organization
                    ? [{ id: details.organization.id, name: details.organization.name }]
                    : []
                }
              />
            )}

            {/* OFFICER: CLUB PROFILE */}
            {!isAdmin && section === 'profile' && (
              <div style={{ display: 'grid', gap: 18 }}>
                <div className="ws-page-head">
                  <h1>Club profile</h1>
                  {details.organization && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      {(details.organization.status === 'draft' || details.organization.status === 'rejected') && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleOrgStatusChange(details.organization.id, 'pending')}
                        >
                          Submit for approval
                        </button>
                      )}
                      {details.organization.status === 'published' && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleOrgStatusChange(details.organization.id, 'archived')}
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {!details.organization ? (
                  <p style={{ color: 'var(--text-muted)' }}>No organization assigned. Contact OSAS.</p>
                ) : (
                  <div className="ws-two-col">
                    <form onSubmit={handleProfileSave} style={{ display: 'grid', gap: 16 }}>
                      {(details.organization.status === 'pending' || details.organization.status === 'archived') && (
                        <div className="alert alert-amber">
                          {details.organization.status === 'pending'
                            ? 'Pending approval: profile is read-only until reviewed by OSAS.'
                            : 'Archived: profile cannot be edited.'}
                        </div>
                      )}

                      <fieldset
                        disabled={details.organization.status === 'pending' || details.organization.status === 'archived'}
                        style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 16 }}
                      >
                        <div className="card">
                          <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                            <h2 style={{ fontSize: 16 }}>About</h2>
                            <div className="form-group">
                              <label htmlFor="org-name-readonly">Organization name</label>
                              <input
                                id="org-name-readonly"
                                className="form-control"
                                value={details.organization.name}
                                disabled
                              />
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                Name and officer assignments are managed by OSAS.
                              </span>
                            </div>

                            <div className="form-group">
                              <label htmlFor="organization-description">Description</label>
                              <textarea
                                id="organization-description"
                                className="form-control"
                                rows={4}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="card">
                          <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                            <h2 style={{ fontSize: 16 }}>Official links</h2>
                            {links.map((link, index) => (
                              <div className="link-editor-row" key={index}>
                                <div className="form-group">
                                  <label htmlFor={`link-label-${index}`}>Label</label>
                                  <input
                                    id={`link-label-${index}`}
                                    className="form-control"
                                    value={link.label}
                                    onChange={(e) => handleLinkChange(index, 'label', e.target.value)}
                                    placeholder="Facebook page"
                                  />
                                </div>
                                <div className="form-group">
                                  <label htmlFor={`link-url-${index}`}>URL</label>
                                  <input
                                    id={`link-url-${index}`}
                                    type="url"
                                    className="form-control"
                                    value={link.url}
                                    onChange={(e) => handleLinkChange(index, 'url', e.target.value)}
                                    placeholder="https://example.com"
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  onClick={() => setLinks((cur) => cur.filter((_, pos) => pos !== index))}
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                            <div>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setLinks((cur) => [...cur, emptyLink()])}
                              >
                                + Add link
                              </button>
                            </div>
                          </div>
                        </div>

                        <div>
                          <button type="submit" className="btn btn-primary">Save changes</button>
                        </div>
                      </fieldset>
                    </form>

                    <aside className="card">
                      <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h2 style={{ fontSize: 16 }}>Student preview</h2>
                          <span className={`badge badge-${details.organization.status}`}>
                            {statusText[details.organization.status] || details.organization.status}
                          </span>
                        </div>
                        <div className="cover-placeholder">{details.organization.name}</div>
                        <strong style={{ fontSize: 16 }}>{details.organization.name}</strong>
                        <p style={{ fontSize: 13 }}>{description || 'Description preview...'}</p>
                        {links.filter((l) => l.label && l.url).map((l, idx) => (
                          <div key={idx} className="official-link-item" style={{ border: '1px solid var(--border)', borderRadius: 8 }}>
                            <span>{l.label}</span>
                            <span>↗</span>
                          </div>
                        ))}
                      </div>
                    </aside>
                  </div>
                )}
              </div>
            )}

            {/* OSAS: OVERVIEW */}
            {isAdmin && section === 'overview' && (
              <div style={{ display: 'grid', gap: 20 }}>
                <div className="ws-page-head">
                  <h1>Overview</h1>
                  <button type="button" className="btn btn-primary" onClick={() => setSection('notices')}>
                    + Post venue notice
                  </button>
                </div>

                <div className="ws-stats-grid">
                  <div className="stat-card">
                    <div className="stat-value">{activeOfficersCount}</div>
                    <div className="stat-label">Active officers</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{pendingItems.length}</div>
                    <div className="stat-label">Items to review</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{activeNoticesCount}</div>
                    <div className="stat-label">Published venue notices</div>
                  </div>
                </div>

                <div className="cards-grid-2">
                  <div className="card">
                    <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                      <div className="section-head" style={{ marginBottom: 0 }}>
                        <h2>Needs review</h2>
                        <button type="button" className="link-btn" onClick={() => setSection('moderation')}>
                          All ›
                        </button>
                      </div>
                      {pendingItems.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>Queue is clear.</p>
                      ) : (
                        pendingItems.slice(0, 4).map((item) => (
                          <div
                            key={`${item.type}-${item.id}`}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}
                          >
                            <div>
                              <strong>{item.title}</strong>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.club} · {item.label}</div>
                            </div>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() => {
                                setReviewItem(item)
                                setModFilter('pending')
                                setSection('moderation')
                              }}
                            >
                              Review
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                      <div className="section-head" style={{ marginBottom: 0 }}>
                        <h2>Officer access</h2>
                        <button type="button" className="link-btn" onClick={() => setSection('officers')}>
                          Manage ›
                        </button>
                      </div>
                      {officers.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>No officer accounts yet.</p>
                      ) : (
                        officers.slice(0, 4).map((officer) => (
                          <div
                            key={officer.id}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}
                          >
                            <div>
                              <strong>{officer.email}</strong>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                {orgNameById[officer.organizationId] || 'Unassigned'} · {officer.active ? 'Active' : 'Inactive'}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="link-btn"
                              onClick={() => handleOfficerChange(officer.id, { active: !officer.active })}
                            >
                              {officer.active ? 'Deactivate' : 'Reactivate'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* OSAS: OFFICERS */}
            {isAdmin && section === 'officers' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h1>Officer accounts &amp; assignments</h1>
                <form
                  onSubmit={handleCreateOfficer}
                  className="card"
                  style={{ padding: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}
                >
                  <div className="form-group" style={{ flex: '1 1 180px' }}>
                    <label htmlFor="new-officer-email">Email</label>
                    <input
                      id="new-officer-email"
                      type="email"
                      className="form-control"
                      placeholder="officer@ganap.local"
                      value={newOfficer.email}
                      onChange={(e) => setNewOfficer((cur) => ({ ...cur, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1 1 160px' }}>
                    <label htmlFor="new-officer-password">Password (min 8)</label>
                    <input
                      id="new-officer-password"
                      type="password"
                      className="form-control"
                      minLength={8}
                      value={newOfficer.password}
                      onChange={(e) => setNewOfficer((cur) => ({ ...cur, password: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: '1 1 180px' }}>
                    <label htmlFor="new-officer-org">Organization</label>
                    <select
                      id="new-officer-org"
                      className="form-control"
                      value={newOfficer.organizationId}
                      onChange={(e) => setNewOfficer((cur) => ({ ...cur, organizationId: e.target.value }))}
                    >
                      <option value="">Unassigned</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>{org.name}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-primary">Add officer</button>
                </form>

                <div className="table-wrap">
                  <table className="ws-table">
                    <thead>
                      <tr>
                        <th scope="col">Officer</th>
                        <th scope="col">Organization</th>
                        <th scope="col">Active</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {officers.map((officer) => (
                        <tr key={officer.id}>
                          <td data-label="Officer">{officer.email}</td>
                          <td data-label="Organization">
                            <select
                              aria-label={`Organization for ${officer.email}`}
                              className="form-control"
                              value={officer.organizationId || ''}
                              onChange={(e) =>
                                handleOfficerChange(officer.id, { organizationId: e.target.value || null })
                              }
                            >
                              <option value="">Unassigned</option>
                              {organizations.map((org) => (
                                <option key={org.id} value={org.id}>{org.name}</option>
                              ))}
                            </select>
                          </td>
                          <td data-label="Active">
                            <input
                              type="checkbox"
                              aria-label={`Active status for ${officer.email}`}
                              checked={officer.active}
                              onChange={(e) => handleOfficerChange(officer.id, { active: e.target.checked })}
                            />
                          </td>
                          <td data-label="Actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--error)' }}
                              onClick={() => handleDeleteOfficer(officer)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* OSAS: VENUE NOTICES */}
            {isAdmin && section === 'notices' && (
              <ContentManagement
                user={user}
                organizations={organizations}
                mode="notices"
                onDataChanged={loadOsasData}
              />
            )}

            {/* OSAS: MODERATION */}
            {isAdmin && section === 'moderation' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h1>Moderation queue</h1>
                <div className="pill-nav">
                  {[
                    ['all', 'All'],
                    ['pending', `Needs review (${pendingItems.length})`],
                    ['published', 'Published'],
                    ['rejected', 'Rejected'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`pill-tab${modFilter === key ? ' is-active' : ''}`}
                      onClick={() => setModFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="ws-two-col">
                  <div className="table-wrap">
                    <table className="ws-table">
                      <thead>
                        <tr>
                          <th scope="col">Item</th>
                          <th scope="col">Club</th>
                          <th scope="col">Type</th>
                          <th scope="col">Status</th>
                          <th scope="col">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredModeration.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ color: 'var(--text-muted)' }}>No items in this view.</td>
                          </tr>
                        ) : (
                          filteredModeration.map((item) => (
                            <tr key={`${item.type}-${item.id}`}>
                              <td data-label="Item"><strong>{item.title}</strong></td>
                              <td data-label="Club">{item.club}</td>
                              <td data-label="Type">{item.label}</td>
                              <td data-label="Status">
                                <span className={`badge badge-${item.status}`}>
                                  {statusText[item.status] || item.status}
                                </span>
                              </td>
                              <td data-label="Action">
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setReviewItem(item)}
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <aside className="card">
                    <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                      <h2 style={{ fontSize: 16 }}>Review item</h2>
                      {!reviewItem ? (
                        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                          Select an item from the queue to inspect and approve or reject.
                        </p>
                      ) : (
                        <>
                          <div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {reviewItem.club} · {reviewItem.label}
                            </div>
                            <strong style={{ fontSize: 16 }}>{reviewItem.title}</strong>
                          </div>
                          {reviewItem.body && <p style={{ fontSize: 13 }}>{reviewItem.body}</p>}
                          {reviewItem.link && (
                            <a href={reviewItem.link} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>
                              Official link ↗
                            </a>
                          )}
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {reviewItem.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleModerationStatus(reviewItem, 'published')}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleModerationStatus(reviewItem, 'rejected')}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {reviewItem.status !== 'archived' && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleModerationStatus(reviewItem, 'archived')}
                              >
                                Archive
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </aside>
                </div>
              </div>
            )}

            {/* OSAS: ORGANIZATIONS */}
            {isAdmin && section === 'organizations' && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h1>Organizations</h1>
                <form onSubmit={handleCreateOrganization} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    aria-label="New organization name"
                    className="form-control"
                    style={{ maxWidth: 320 }}
                    placeholder="Organization name"
                    value={newOrganization}
                    onChange={(e) => setNewOrganization(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary">Add organization</button>
                </form>

                <div className="table-wrap">
                  <table className="ws-table">
                    <thead>
                      <tr>
                        <th scope="col">Name</th>
                        <th scope="col">Status</th>
                        <th scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {organizations.map((org) => (
                        <tr key={org.id}>
                          <td data-label="Name">
                            {editingOrgId === org.id ? (
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                <input
                                  aria-label="Edit organization name"
                                  className="form-control"
                                  value={editingOrgName}
                                  onChange={(e) => setEditingOrgName(e.target.value)}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleRenameOrganization(org.id)}
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => {
                                    setEditingOrgId(null)
                                    setEditingOrgName('')
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <strong>{org.name}</strong>
                            )}
                          </td>
                          <td data-label="Status">
                            <span className={`badge badge-${org.status}`}>
                              {statusText[org.status] || org.status}
                            </span>
                          </td>
                          <td data-label="Actions">
                            <div className="ws-table-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setEditingOrgId(org.id)
                                  setEditingOrgName(org.name)
                                }}
                              >
                                Rename
                              </button>
                              {(org.status === 'draft' || org.status === 'rejected') && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleOrgStatusChange(org.id, 'pending')}
                                >
                                  Submit
                                </button>
                              )}
                              {org.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleOrgStatusChange(org.id, 'published')}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleOrgStatusChange(org.id, 'rejected')}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {org.status !== 'archived' && (
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => handleOrgStatusChange(org.id, 'archived')}
                                >
                                  Archive
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ color: 'var(--error)' }}
                                onClick={() => handleDeleteOrganization(org)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
