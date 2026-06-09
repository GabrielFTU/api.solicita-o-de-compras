import { createContext, useContext, useState, useCallback } from 'react'
import api from '../api/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('fluvimar_user')
    return stored ? JSON.parse(stored) : null
  })

  const login = useCallback(async (username, password) => {
    const { data } = await api.post('/api/auth/login', { username, password })
    // data = TokenResponseDto: { token, name, username, role, expiresAt }
    localStorage.setItem('fluvimar_token', data.token)
    const user = {
      name: data.name,
      username: data.username,
      role: data.role,
      permissions: data.permissions ?? [],
    }
    localStorage.setItem('fluvimar_user', JSON.stringify(user))
    setUser(user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('fluvimar_token')
    localStorage.removeItem('fluvimar_user')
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
