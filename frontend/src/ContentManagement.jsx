import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createContent,
  deleteContent,
  getContent,
  updateContent,
  updateContentStatus,
  updateEventCancelled,
} from './api.js'
import { validateContent } from './contentValidation.js'
import { statusText } from './status.js'

const TYPES = {
  events: {
    label: 'Events',
    singular: 'event',
    fields: [
      { name: 'title', label: 'Title *' },
      { name: 'category', label: 'Category *' },
      { name: 'organizationId', label: 'Organization *', select: true },
      { name: 'description', label: 'Description *', textarea: true },
      { name: 'start', label: 'Start date/time *', type: 'datetime-local' },
      { name: 'end', label: 'End date/time *', type: 'datetime-local' },
      { name: 'venue', label: 'Venue *' },
      { name: 'link', label: 'External link (optional)', type: 'url' },
    ],
  },
  announcements: {
    label: 'Announcements',
    singular: 'announcement',
    fields: [
      { name: 'title', label: 'Title *' },
      { name: 'category', label: 'Category *' },
      { name: 'organizationId', label: 'Organization *', select: true },
      { name: 'body', label: 'Body *', textarea: true },
      { name: 'link', label: 'Official link (optional)', type: 'url' },
      { name: 'expiryDate', label: 'Expiry date (optional)', type: 'date' },
    ],
  },
  notices: {
    label: 'Venue notices',
    singular: 'venue notice',
    fields: [
      { name: 'venueName', label: 'Venue name *' },
      { name: 'noticeType', label: 'Notice type *' },
      { name: 'details', label: 'Details *', textarea: true },
      { name: 'affectedStart', label: 'Affected from *', type: 'datetime-local' },
      { name: 'affectedEnd', label: 'Affected until *', type: 'datetime-local' },
    ],
  },
}

function toLocalDatetimeInput(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toFormValue(field, value) {
  if (!value) return ''
  if (field.type === 'date') return String(value).slice(0, 10)
  if (field.type === 'datetime-local') return toLocalDatetimeInput(value)
  return value
}

function emptyValues(type, defaultOrgId = '') {
  const values = {}
  for (const field of TYPES[type].fields) {
    values[field.name] = field.name === 'organizationId' ? defaultOrgId : ''
  }
  return values
}

function valuesFromRecord(type, record) {
  const values = {}
  for (const field of TYPES[type].fields) {
    values[field.name] = toFormValue(field, record[field.name])
  }
  return values
}

function statusBadgeClass(status) {
  return `badge badge-${status || 'draft'}`
}

export default function ContentManagement({ user, organizations, mode = 'all', onDataChanged }) {
  const isNoticesOnly = mode === 'notices'
  const defaultOrgId = user.role === 'officer' && organizations.length === 1 ? organizations[0].id : ''

  const [events, setEvents] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [notices, setNotices] = useState([])
  const [filter, setFilter] = useState('all')
  const [editor, setEditor] = useState(null) // null | { type, id, status }
  const [values, setValues] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const reload = useCallback(async () => {
    const requests = isNoticesOnly
      ? [getContent('notices')]
      : [getContent('events'), getContent('announcements')]
    const results = await Promise.all(requests)
    if (isNoticesOnly) {
      setNotices(results[0].notices)
    } else {
      setEvents(results[0].events)
      setAnnouncements(results[1].announcements)
    }
    if (onDataChanged) onDataChanged()
  }, [isNoticesOnly, onDataChanged])

  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    reload()
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reload])
  /* oxlint-enable react/set-state-in-effect */

  const combinedRows = useMemo(() => {
    if (isNoticesOnly) {
      return notices.map((n) => ({ ...n, _type: 'notices', _title: `${n.venueName} · ${n.noticeType}` }))
    }
    return [
      ...events.map((e) => ({ ...e, _type: 'events', _title: e.title })),
      ...announcements.map((a) => ({ ...a, _type: 'announcements', _title: a.title })),
    ]
  }, [isNoticesOnly, notices, events, announcements])

  const filteredRows = useMemo(() => {
    return combinedRows.filter((row) => {
      if (filter === 'all') return true
      if (filter === 'events' || filter === 'announcements') return row._type === filter
      return row.status === filter
    })
  }, [combinedRows, filter])

  function openNew(type) {
    setValues(emptyValues(type, defaultOrgId))
    setEditor({ type, id: null, status: 'draft' })
    setError('')
    setMessage('')
  }

  function openEdit(row) {
    setValues(valuesFromRecord(row._type, row))
    setEditor({ type: row._type, id: row.id, status: row.status })
    setError('')
    setMessage('')
  }

  async function saveRecord(submitForReview = false) {
    const validationErrors = validateContent(editor.type, values)
    if (validationErrors.length) {
      setError(validationErrors.join(' '))
      return
    }

    setError('')
    setMessage('')
    try {
      let saved
      if (editor.id) {
        const res = await updateContent(editor.type, editor.id, values)
        saved = res[editor.type.replace(/s$/, '')]
      } else {
        const res = await createContent(editor.type, values)
        saved = res[editor.type.replace(/s$/, '')]
      }

      if (submitForReview && saved) {
        const nextStatus = editor.type === 'notices' ? 'published' : 'pending'
        if (saved.status !== nextStatus) {
          await updateContentStatus(editor.type, saved.id, nextStatus)
        }
      }

      await reload()
      setEditor(null)
      setMessage(
        submitForReview
          ? editor.type === 'notices'
            ? 'Venue notice published.'
            : 'Saved and submitted for OSAS approval.'
          : 'Saved as draft.',
      )
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleStatus(type, id, status) {
    setError('')
    setMessage('')
    try {
      await updateContentStatus(type, id, status)
      await reload()
      setMessage(`Status changed to ${statusText[status] || status}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCancelled(row) {
    setError('')
    setMessage('')
    try {
      await updateEventCancelled(row.id, !row.cancelled)
      await reload()
      setMessage(row.cancelled ? 'Event marked as not cancelled.' : 'Event marked cancelled.')
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(type, id, title) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
      return
    }
    setError('')
    setMessage('')
    try {
      await deleteContent(type, id)
      await reload()
      if (editor?.id === id) {
        setEditor(null)
      }
      setMessage(`Deleted "${title}".`)
    } catch (err) {
      setError(err.message)
    }
  }

  const liveErrors = editor ? validateContent(editor.type, values) : []

  if (editor) {
    const typeCfg = TYPES[editor.type]
    return (
      <div style={{ display: 'grid', gap: 18 }}>
        <div className="ws-page-head">
          <div>
            <button type="button" className="link-btn" onClick={() => setEditor(null)}>
              ← {isNoticesOnly ? 'Venue notices' : 'My content'}
            </button>
            <h1 style={{ marginTop: 4 }}>
              {editor.id ? `Edit ${typeCfg.singular}` : `New ${typeCfg.singular}`}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {editor.id && (user.role === 'osas' || editor.status !== 'pending') && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ color: 'var(--error)', borderColor: 'var(--error-border)' }}
                onClick={() => handleDelete(editor.type, editor.id, values.title || values.venueName || 'record')}
              >
                Delete
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => saveRecord(false)}>
              Save draft
            </button>
            <button type="button" className="btn btn-primary" onClick={() => saveRecord(true)}>
              {editor.type === 'notices' ? 'Publish notice' : 'Submit for approval'}
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="ws-two-col">
          <div className="card">
            <div className="card-body" style={{ display: 'grid', gap: 14 }}>
              {typeCfg.fields.map((field) => (
                <div className="form-group" key={field.name}>
                  <label htmlFor={`field-${field.name}`}>{field.label}</label>
                  {field.select ? (
                    <select
                      id={`field-${field.name}`}
                      className="form-control"
                      disabled={user.role === 'officer' && organizations.length === 1}
                      value={values[field.name] || ''}
                      onChange={(e) => setValues((cur) => ({ ...cur, [field.name]: e.target.value }))}
                    >
                      <option value="">Select organization</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>{org.name}</option>
                      ))}
                    </select>
                  ) : field.textarea ? (
                    <textarea
                      id={`field-${field.name}`}
                      className="form-control"
                      rows={4}
                      value={values[field.name] || ''}
                      onChange={(e) => setValues((cur) => ({ ...cur, [field.name]: e.target.value }))}
                    />
                  ) : (
                    <input
                      id={`field-${field.name}`}
                      type={field.type || 'text'}
                      className="form-control"
                      value={values[field.name] || ''}
                      onChange={(e) => setValues((cur) => ({ ...cur, [field.name]: e.target.value }))}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <aside style={{ display: 'grid', gap: 14 }}>
            <div className="card">
              <div className="card-body" style={{ display: 'grid', gap: 12 }}>
                <h2 style={{ fontSize: 16 }}>
                  {editor.type === 'notices' ? 'Student preview' : 'Status'}
                </h2>
                <div>
                  <span className={statusBadgeClass(editor.status)}>
                    {statusText[editor.status] || editor.status}
                  </span>
                </div>

                {editor.type === 'notices' && (
                  <div className="alert alert-amber">
                    <strong>{values.venueName || '[Venue]'} · {values.noticeType || '[Notice type]'}</strong>
                    <p style={{ fontSize: 12, marginTop: 4 }}>
                      {values.details || 'Informational only. Does not create a booking.'}
                    </p>
                  </div>
                )}

                {liveErrors.length > 0 && (
                  <div className="alert alert-amber">
                    <strong>{liveErrors.length} issue{liveErrors.length === 1 ? '' : 's'} to fix</strong>
                    <p style={{ fontSize: 12, marginTop: 4 }}>{liveErrors.join(' ')}</p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="ws-page-head">
        <h1>{isNoticesOnly ? 'Venue notices' : 'My content'}</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isNoticesOnly ? (
            <button type="button" className="btn btn-primary" onClick={() => openNew('notices')}>
              + Post venue notice
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={() => openNew('events')}>
                + New event
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => openNew('announcements')}>
                + New announcement
              </button>
            </>
          )}
        </div>
      </div>

      {!isNoticesOnly && (
        <div className="pill-nav">
          {[
            ['all', 'All'],
            ['events', 'Events'],
            ['announcements', 'Announcements'],
            ['draft', 'Drafts'],
            ['pending', 'Pending'],
            ['rejected', 'Rejected'],
            ['archived', 'Archived'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`pill-tab${filter === key ? ' is-active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {message && <div className="alert alert-info" role="status">{message}</div>}

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
      ) : filteredRows.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No records yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="ws-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={`${row._type}-${row.id}`}>
                  <td data-label="Title">
                    <strong>{row._title}</strong>
                    {row._type === 'events' && row.cancelled && (
                      <span className="badge badge-cancelled" style={{ marginLeft: 8 }}>Cancelled</span>
                    )}
                  </td>
                  <td data-label="Type" style={{ textTransform: 'capitalize' }}>
                    {TYPES[row._type].singular}
                  </td>
                  <td data-label="Status">
                    <span className={statusBadgeClass(row.status)}>
                      {statusText[row.status] || row.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="ws-table-actions">
                      {row._type !== 'notices' && ['draft', 'rejected'].includes(row.status) && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatus(row._type, row.id, 'pending')}
                        >
                          Submit
                        </button>
                      )}
                      {row._type === 'notices' && row.status === 'draft' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleStatus(row._type, row.id, 'published')}
                        >
                          Publish
                        </button>
                      )}
                      {row.status !== 'pending' && row.status !== 'archived' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(row)}
                        >
                          Edit
                        </button>
                      )}
                      {row._type === 'events' && row.status !== 'pending' && row.status !== 'archived' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCancelled(row)}
                        >
                          {row.cancelled ? 'Uncancel' : 'Cancel'}
                        </button>
                      )}
                      {row.status !== 'archived' && (user.role === 'osas' || row.status !== 'pending') && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleStatus(row._type, row.id, 'archived')}
                        >
                          Archive
                        </button>
                      )}
                      {(user.role === 'osas' || row.status !== 'pending') && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--error)' }}
                          onClick={() => handleDelete(row._type, row.id, row._title)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
