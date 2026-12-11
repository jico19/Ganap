import { useCallback, useEffect, useState } from 'react'
import Login from './Login.jsx'
import Management from './Management.jsx'
import PublicDashboard from './PublicDashboard.jsx'
import { getCurrentUser } from './api.js'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [view, setView] = useState('public')

  const clearUser = useCallback(() => {
    setUser(null)
    setView('public')
  }, [])

  const handleLogin = useCallback((nextUser) => {
    setUser(nextUser)
    setView('workspace')
  }, [])

  useEffect(() => {
    getCurrentUser()
      .then((data) => {
        setUser(data.user)
        setView('workspace')
      })
      .catch(() => {
        setUser(null)
        setView('public')
      })
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <main className="login-page">
        <p>Checking your session...</p>
      </main>
    )
  }

  if (user && view === 'workspace') {
    return (
      <Management
        user={user}
        onLogout={clearUser}
        onViewPublic={() => setView('public')}
      />
    )
  }

  if (view === 'login' && !user) {
    return (
      <Login
        onLogin={handleLogin}
        onBrowse={() => setView('public')}
      />
    )
  }

  return (
    <>
      <PublicDashboard
        user={user}
        onLogin={() => setView(user ? 'workspace' : 'login')}
      />
      <footer className="app-footer">
        Ganap — Student Club Events &amp; Announcement Hub
      </footer>
    </>
  )
}

export default App
