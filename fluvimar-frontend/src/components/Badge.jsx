import styles from './Badge.module.css'

const TONE_CLASS = {
  neutral: styles.neutral,
  info:    styles.info,
  warning: styles.warning,
  violet:  styles.violet,
  success: styles.success,
  orange:  styles.orange,
  danger:  styles.danger,
}

export default function Badge({ tone = 'neutral', solid = false, className = '', children }) {
  const classes = [
    styles.badge,
    TONE_CLASS[tone],
    solid ? styles.solid : '',
    className,
  ].filter(Boolean).join(' ')

  return <span className={classes}>{children}</span>
}
