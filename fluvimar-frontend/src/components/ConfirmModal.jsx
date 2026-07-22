import Button from './Button'
import styles from './ConfirmModal.module.css'

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  extraLabel,
  onConfirm,
  onCancel,
  onExtra,
  danger = false,
  loading = false,
}) {
  if (!open) return null

  function handleOverlayClick() {
    if (!loading) onCancel?.()
  }

  return (
    <div className={styles.overlay} onClick={handleOverlayClick} role="presentation">
      <div
        className={styles.modal}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmModalTitle"
      >
        <h2 id="confirmModalTitle" className={styles.title}>{title}</h2>
        {message && <p className={styles.message}>{message}</p>}
        <div className={styles.actions}>
          <div className={styles.actionsLeft}>
            <Button variant="secondary" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </Button>
            {extraLabel && (
              <Button variant="link" tone="danger" onClick={onExtra} disabled={loading}>
                {extraLabel}
              </Button>
            )}
          </div>
          <Button
            variant={danger ? 'danger-solid' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
