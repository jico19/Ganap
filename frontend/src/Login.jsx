import { useState } from 'react'
import { login } from './api.js'

export default function Login({ onLogin, onBrowse }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const data = await login(email, password)
      onLogin(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div>
          <span className="brand-mark" aria-label="Ganap">
            Ganap<span className="brand-dot">.</span>
          </span>
          <h1 style={{ fontSize: 22, marginTop: 10 }}>Officer &amp; OSAS login</h1>
          <p style={{ fontSize: 14, marginTop: 4 }}>
            Sign in to manage your organization or review campus submissions.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              className={`form-control${error ? ' is-invalid' : ''}`}
              placeholder="officer@ganap.local"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={`form-control${error ? ' is-invalid' : ''}`}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          No public sign-up. Accounts are created and managed by OSAS.
        </p>

        <button type="button" className="btn btn-secondary btn-full" onClick={onBrowse}>
          Back to public dashboard
        </button>
      </div>
    </main>
  )
}
