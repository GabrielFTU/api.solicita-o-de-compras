import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import api from '../api/api'
import authBridge from '../utils/authBridge'
import authStorage from '../utils/authStorage'

const AuthContext = createContext(null)

// Maior atraso seguro para setTimeout (~24.8 dias); expirações mais longas são reagendadas.
const MAX_TIMEOUT_MS = 2_147_483_000

function readStoredUser() {
  const stored = authStorage.get('fluvimar_user')
  const expiresAt = authStorage.get('fluvimar_token_expires_at')
  if (!stored) return null
  if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
    authStorage.clearAll()
    return null
  }
  return JSON.parse(stored)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const timerRef = useRef(null)
  const scheduleExpiryRef = useRef(null)

  const forceLogout = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
    authStorage.clearAll()
    localStorage.setItem('fluvimar_session_expired', '1')
    setUser(null)
  }, [])

  // Expirações maiores que MAX_TIMEOUT_MS precisam reagendar a si mesmas; usamos um ref
  // para evitar a auto-referência direta de `scheduleExpiry` dentro do próprio useCallback.
  const scheduleExpiry = useCallback((expiresAt) => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
    const ms = new Date(expiresAt).getTime() - Date.now()
    if (ms > MAX_TIMEOUT_MS) {
      timerRef.current = setTimeout(() => scheduleExpiryRef.current?.(expiresAt), MAX_TIMEOUT_MS)
    } else {
      // Sempre agenda de forma assíncrona (mesmo com ms <= 0) para nunca disparar
      // o logout de forma síncrona dentro de um efeito.
      timerRef.current = setTimeout(forceLogout, Math.max(ms, 0))
    }
  }, [forceLogout])

  useEffect(() => { scheduleExpiryRef.current = scheduleExpiry }, [scheduleExpiry])

  // Registra a ponte usada pelo interceptor do axios e agenda o logout automático
  // com base na expiração já armazenada (ex.: após um refresh de página).
  useEffect(() => {
    authBridge.forceLogout = forceLogout
    const storedExpiry = authStorage.get('fluvimar_token_expires_at')
    if (user && storedExpiry) scheduleExpiry(storedExpiry)
    return () => {
      authBridge.forceLogout = null
      if (timerRef.current) clearTimeout(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback(async (username, password, rememberMe = true) => {
    const { data } = await api.post('/api/auth/login', { username, password })
    // data = TokenResponseDto: { id, token, name, username, role, expiresAt }
    // "Manter conectado" marcado -> localStorage (sobrevive ao fechar o navegador, token válido pelos dias configurados no backend).
    // Desmarcado -> sessionStorage (a sessão termina ao fechar a aba/navegador, mesmo o token ainda sendo válido no servidor).
    const nextUser = {
      id: data.id,
      name: data.name,
      username: data.username,
      role: data.role,
      permissions: data.permissions ?? [],
    }
    authStorage.setAll({
      fluvimar_token: data.token,
      fluvimar_token_expires_at: data.expiresAt,
      fluvimar_user: JSON.stringify(nextUser),
    }, rememberMe)
    localStorage.removeItem('fluvimar_session_expired')
    setUser(nextUser)
    scheduleExpiry(data.expiresAt)
  }, [scheduleExpiry])

  const logout = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null }
    authStorage.clearAll()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
