import { Link } from 'react-router-dom'
import styles from './Button.module.css'

const VARIANT_CLASS = {
  primary:        styles.primary,
  secondary:      styles.secondary,
  danger:         styles.danger,
  'danger-solid': styles.dangerSolid,
  link:           styles.link,
}

const SIZE_CLASS = { md: styles.md, sm: styles.sm }
const TONE_CLASS = { primary: styles.tonePrimary, danger: styles.toneDanger, neutral: styles.toneNeutral }

export default function Button({
  variant = 'primary',
  size = 'md',
  tone = 'primary',
  to,
  loading = false,
  disabled = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    styles.btn,
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    variant === 'link' ? TONE_CLASS[tone] : '',
    className,
  ].filter(Boolean).join(' ')

  const content = loading ? <span className={styles.spinner} /> : children

  if (to && !disabled) {
    return <Link to={to} className={classes} {...rest}>{content}</Link>
  }

  return (
    <button type="button" className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  )
}
