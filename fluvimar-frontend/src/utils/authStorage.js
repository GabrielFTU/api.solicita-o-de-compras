// Abstrai onde os dados de sessão (token/usuário/expiração) ficam guardados:
// localStorage quando "Manter conectado" está marcado (sobrevive ao fechar o navegador),
// sessionStorage quando não (a sessão termina ao fechar a aba/navegador).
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
