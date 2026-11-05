/**
 * Manages the anonymous/authenticated client session token for seat locking.
 * Persisted in sessionStorage across page navigations in the same browser tab.
 */
export function getClientToken() {
  const STORAGE_KEY = 'cinem_client_token'
  let token = sessionStorage.getItem(STORAGE_KEY)
  if (!token) {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      token = crypto.randomUUID()
    } else {
      token = 'client-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now().toString(36)
    }
    sessionStorage.setItem(STORAGE_KEY, token)
  }
  return token
}

export function clearClientToken() {
  sessionStorage.removeItem('cinem_client_token')
}

