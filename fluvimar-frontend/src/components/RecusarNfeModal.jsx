import { useState } from 'react'
import styles from './RecusarNfeModal.module.css'

export default function RecusarNfeModal({ numero, onClose, onConfirm }) {
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleConfirm() {
    if (justificativa.trim().length < 5) {
      setErro('Justificativa obrigatória (mínimo 5 caracteres).')
      return
    }
    setSaving(true)
    setErro(null)
    try {
      await onConfirm(justificativa.trim())
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao recusar solicitação.')
      setSaving(false)
    }
  }

  function handleOverlayClick() {
    if (!saving) onClose()
  }

  return (
    <div className={styles.overlay} onClick={handleOverlayClick} role="presentation">
      <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className={styles.title}>Recusar solicitação de NFE</h2>
        <p className={styles.sub}>Informe o motivo da recusa de <strong>{numero}</strong>.</p>

        <textarea
          className={`${styles.textarea} ${erro ? styles.textareaError : ''}`}
          value={justificativa}
          onChange={e => { setJustificativa(e.target.value); if (erro) setErro(null) }}
          rows={3}
          maxLength={500}
          placeholder="Ex: Falta de cadastro do produto"
          autoFocus
        />
        {erro && <p className={styles.erro}>{erro}</p>}

        <div className={styles.actions}>
          <button type="button" className={styles.btnCancel} onClick={onClose} disabled={saving}>Cancelar</button>
          <button type="button" className={styles.btnConfirm} onClick={handleConfirm} disabled={saving}>
            {saving ? 'Recusando...' : 'Recusar'}
          </button>
        </div>
      </div>
    </div>
  )
}
