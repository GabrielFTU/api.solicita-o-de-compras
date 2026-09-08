import { useState } from 'react'
import Button from './Button'
import styles from './RecusarPedidoModal.module.css'

export default function RecusarPedidoModal({ numero, onClose, onConfirm }) {
  const [justificativa, setJustificativa] = useState('')
  const [erro, setErro] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleConfirm() {
    if (justificativa.trim().length < 5) {
      setErro('Motivo obrigatório (mínimo 5 caracteres).')
      return
    }
    setSaving(true)
    setErro(null)
    try {
      await onConfirm(justificativa.trim())
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao recusar pedido.')
      setSaving(false)
    }
  }

  function handleOverlayClick() {
    if (!saving) onClose()
  }

  return (
    <div className={styles.overlay} onClick={handleOverlayClick} role="presentation">
      <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className={styles.title}>Recusar pedido de compra</h2>
        <p className={styles.sub}>Informe o motivo da recusa do pedido <strong>{numero}</strong>.</p>

        <textarea
          className={`${styles.textarea} ${erro ? styles.textareaError : ''}`}
          value={justificativa}
          onChange={e => { setJustificativa(e.target.value); if (erro) setErro(null) }}
          rows={3}
          maxLength={500}
          placeholder="Ex: Fora do orçamento aprovado para este mês"
          autoFocus
        />
        {erro && <p className={styles.erro}>{erro}</p>}

        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="danger-solid" onClick={handleConfirm} loading={saving}>Recusar pedido</Button>
        </div>
      </div>
    </div>
  )
}
