const KEYS = ['fluvimar_token', 'fluvimar_user', 'fluvimar_token_expires_at']

function get(key) {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key)
}

function setAll(values, persist) {
  const target = persist ? localStorage : sessionStorage
  const other = persist ? sessionStorage : localStorage
  Object.entries(values).forEach(([key, value]) => {
    target.setItem(key, value)
    other.removeItem(key)
  })
}

function clearAll() {
  KEYS.forEach(key => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  })
}

export default { get, setAll, clearAll }
