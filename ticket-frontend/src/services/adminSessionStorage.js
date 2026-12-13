const STORAGE_KEY = 'cinem_admin_session'

function accessStore(getStore, callback) {
  try {
    return callback(getStore())
  } catch {
    return null
  }
}

const session = () => sessionStorage
const local = () => localStorage

export function readAdminSession() {
  const read = (store) => JSON.parse(store.getItem(STORAGE_KEY))
  return accessStore(session, read) || accessStore(local, read)
}

export function clearStoredAdminSession() {
  const clear = (store) => store.removeItem(STORAGE_KEY)
  accessStore(session, clear)
  accessStore(local, clear)
}

export function writeAdminSession({ accessToken, user }, rememberMe = true) {
  clearStoredAdminSession()
  const target = rememberMe ? local : session
  // The refresh token lives in the HttpOnly cookie, not JS storage.
  accessStore(target, (store) => store.setItem(STORAGE_KEY, JSON.stringify({ accessToken, user })))
}
