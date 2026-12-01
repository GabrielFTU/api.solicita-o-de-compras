import { statusLabel, statusTone } from '../utils/status'
import styles from './StatusTag.module.css'

export default function StatusTag({ status, size = 'md', className = '' }) {
  return (
    <span
      className={`${styles.status} ${size === 'lg' ? styles.lg : ''} ${className}`}
      style={{ '--status-color': `var(--status-${statusTone(status)})` }}
    >
      {statusLabel(status)}
    </span>
  )
}
