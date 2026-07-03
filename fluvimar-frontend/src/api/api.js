import axios from 'axios'
import authBridge from '../utils/authBridge'
import authStorage from '../utils/authStorage'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(config => {
  const token = authStorage.get('fluvimar_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status
    const isLoginRequest = (error.config?.url || '').includes('/api/auth/login')
    if (status === 401 && !isLoginRequest) {
      authBridge.forceLogout?.()
    }
    return Promise.reject(error)
  }
)

export default api
