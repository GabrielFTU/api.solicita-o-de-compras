import { useEffect } from 'react'
import styles from './Toast.module.css'

export default function Toast({ message, tone = 'success', onClose, duration = 4500 }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => onClose?.(), duration)
    return () => clearTimeout(t)
  }, [message, duration, onClose])

  if (!message) return null

  return (
    <div className={`${styles.toast} ${tone === 'error' ? styles.error : ''}`} role="status">
      {message}
    </div>
  )
}
