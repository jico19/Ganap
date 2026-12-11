async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.error || data.errors?.join(' ') || 'Request failed.')
    error.status = response.status
    throw error
  }

  return data
}

export function login(email, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function logout() {
  return request('/auth/logout', { method: 'POST' })
}

export function getCurrentUser() {
  return request('/auth/me')
}

export function getManagement() {
  return request('/management')
}

export function getOrganizations() {
  return request('/organizations')
}

export function createOrganization(name) {
  return request('/organizations', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export function updateOrganizationName(id, name) {
  return request(`/organizations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

export function deleteOrganization(id) {
  return request(`/organizations/${id}`, {
    method: 'DELETE',
  })
}

export function getUsers() {
  return request('/users')
}

export function createUser(payload) {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateUser(id, patch) {
  return request(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function deleteUser(id) {
  return request(`/users/${id}`, {
    method: 'DELETE',
  })
}

export function getPublicOrganization(id) {
  return request(`/public/organizations/${id}`)
}

export function updateOrganizationProfile(id, profile) {
  return request(`/organizations/${id}/profile`, {
    method: 'PATCH',
    body: JSON.stringify(profile),
  })
}

export function updateOrganizationStatus(id, status) {
  return request(`/organizations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

function queryString(params) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      query.set(key, value)
    }
  })
  const text = query.toString()
  return text ? `?${text}` : ''
}

export function getContent(type) {
  return request(`/content/${type}`)
}

export function createContent(type, values) {
  return request(`/content/${type}`, {
    method: 'POST',
    body: JSON.stringify(values),
  })
}

export function updateContent(type, id, values) {
  return request(`/content/${type}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(values),
  })
}

export function deleteContent(type, id) {
  return request(`/content/${type}/${id}`, {
    method: 'DELETE',
  })
}

export function updateContentStatus(type, id, status) {
  return request(`/content/${type}/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function updateEventCancelled(id, cancelled) {
  return request(`/content/events/${id}/cancelled`, {
    method: 'PATCH',
    body: JSON.stringify({ cancelled }),
  })
}

export function getPublicDashboard(params = {}) {
  return request(`/public/dashboard${queryString(params)}`)
}

export function getPublicContent(type, id) {
  return request(`/public/${type}/${id}`)
}
