import { configureHttpClient, httpClient } from '../api/httpClient'

const STORAGE_KEY = 'cinem_admin_session'

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function getToken() {
  return read()?.accessToken ?? null
}

export function getUser() {
  return read()?.user ?? null
}

export function logout() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

// AuthResponse: { accessToken, refreshToken, tokenType, expiresIn, user: UserProfileResponse }
export async function login(email, password) {
  const auth = await httpClient.post('/v1/auth/login', { email, password })
  const session = {
    accessToken: auth.accessToken,
    refreshToken: auth.refreshToken,
    user: auth.user
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // storage unavailable: the session only lives until the page reloads
  }
  return auth.user
}

// A 401 on a request that carried our token means the session is dead.
configureHttpClient({
  getToken,
  onUnauthorized: () => {
    logout()
    if (!window.location.pathname.startsWith('/admin/login')) {
      window.location.assign('/admin/login')
    }
  }
})
