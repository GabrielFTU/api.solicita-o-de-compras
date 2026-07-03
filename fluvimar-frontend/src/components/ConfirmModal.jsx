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
            <button type="button" className={styles.btnCancel} onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            {extraLabel && (
              <button type="button" className={styles.btnExtra} onClick={onExtra} disabled={loading}>
                {extraLabel}
              </button>
            )}
          </div>
          <button
            type="button"
            className={`${styles.btnConfirm} ${danger ? styles.btnDanger : ''}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <span className={styles.spinner} /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
