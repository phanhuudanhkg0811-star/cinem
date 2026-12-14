import { configureHttpClient, httpClient } from '../api/httpClient'
import { clearStoredAdminSession, readAdminSession, writeAdminSession } from './adminSessionStorage'

export function getToken() {
  return readAdminSession()?.accessToken ?? null
}

export function getUser() {
  return readAdminSession()?.user ?? null
}

export function logout() {
  clearStoredAdminSession()
}

export async function login(email, password) {
  const auth = await httpClient.post('/v1/auth/login', { email, password })
  writeAdminSession(auth)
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
