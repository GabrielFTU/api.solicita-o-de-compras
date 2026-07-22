import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import RecusarNfeModal from '../components/RecusarNfeModal'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import Button from '../components/Button'
import Badge from '../components/Badge'
import styles from './NfeRequestDetalhe.module.css'

const STATUS_LABEL = { Pendente: 'Pendente', Lancado: 'Lançado', Recusado: 'Recusado' }
const STATUS_TONE  = { Pendente: 'warning', Lancado: 'success', Recusado: 'danger' }
const PRIORITY_LABEL = { MuitoBaixa: 'Muito baixa', Baixa: 'Baixa', Normal: 'Normal', Alta: 'Alta', Urgente: 'Urgente' }

const ACAO_LABEL = { CREATE: 'Solicitado por', UPDATE: 'Editado por', LANCAR: 'Lançado por', RECUSAR: 'Recusado por', DELETE: 'Excluído por' }
const ACAO_DOT   = { LANCAR: 'dotSuccess', RECUSAR: 'dotDanger', DELETE: 'dotDanger' }

function InfoRow({ label, value }) {
  if (!value) return null
  return (
    <div className={styles.infoRow}>
      <dt className={styles.dt}>{label}</dt>
      <dd className={styles.dd}>{value}</dd>
    </div>
  )
}

export default function NfeRequestDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const podeCriar     = hasPerm(user, PERMS.CRIAR_NFE)
  const podeProcessar = hasPerm(user, PERMS.LANCAR_NFE)

  const [n,           setN]           = useState(null)
  const [auditLogs,   setAuditLogs]   = useState([])
  const [loading,     setLoading]     = useState(true)
  const [erro,        setErro]        = useState(null)
  const [processando, setProcessando] = useState(false)
  const [recusando,   setRecusando]   = useState(false)
  const [lancarConf,  setLancarConf]  = useState(false)
  const [excluirConf, setExcluirConf] = useState(false)
  const [excluindo,   setExcluindo]   = useState(false)
  const [acaoErro,    setAcaoErro]    = useState(null)

  useEffect(() => { document.title = 'Solicitação de NFE | Fluvimar' }, [])

  function carregar() {
    setLoading(true)
    Promise.all([
      api.get(`/api/nfe-requests/${id}`),
      api.get(`/api/nfe-requests/${id}/audit`),
    ])
      .then(([nRes, auditRes]) => {
        setN(nRes.data)
        setAuditLogs([...auditRes.data].reverse())
      })
      .catch(() => setErro('Erro ao carregar solicitação.'))
      .finally(() => setLoading(false))
  }

  useEffect(carregar, [id])

  async function confirmarLancar() {
    setProcessando(true)
    try {
      await api.patch(`/api/nfe-requests/${id}/lancar`)
      setLancarConf(false)
      carregar()
    } catch (err) {
      setAcaoErro(err.response?.data?.message || 'Erro ao lançar solicitação.')
      setLancarConf(false)
    } finally {
      setProcessando(false)
    }
  }

  async function handleRecusarConfirm(justificativa) {
    await api.patch(`/api/nfe-requests/${id}/recusar`, { justificativa })
    setRecusando(false)
    carregar()
  }

  async function confirmarExcluir() {
    setExcluindo(true)
    try {
      await api.delete(`/api/nfe-requests/${id}`)
      navigate('/nfe', { state: { toast: 'Solicitação excluída.' } })
    } catch {
      setAcaoErro('Erro ao excluir solicitação.')
      setExcluirConf(false)
      setExcluindo(false)
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>
  if (erro || !n) return <div className={styles.page}><p className={styles.erro}>{erro ?? 'Solicitação não encontrada.'}</p></div>

  return (
    <div className={styles.page}>
      <div className={styles.card}>

        <div className={styles.topRow}>
          <Button variant="link" to="/nfe">← Voltar</Button>
          <Badge tone={STATUS_TONE[n.status] ?? 'neutral'}>{STATUS_LABEL[n.status] ?? n.status}</Badge>
        </div>

        <h1 className={styles.titulo}>Solicitação Nº {String(n.nfeRequestNumber).padStart(4, '0')}</h1>

        <dl className={styles.info}>
          <InfoRow label="Tipo de Lançamento" value={n.tipoLancamento === 'Nfe' ? 'NFE' : 'Outro (romaneio, etc.)'} />
          {n.tipoLancamento === 'Nfe' && <InfoRow label="Número da NFE" value={n.nfeNumero} />}
          <InfoRow label="Fornecedor" value={n.fornecedor} />
          <InfoRow label="Prioridade" value={PRIORITY_LABEL[n.prioridade] ?? n.prioridade} />
          <InfoRow label="Solicitação de Compra vinculada" value={n.purchaseRequestNumber ? `Nº ${n.purchaseRequestNumber}` : null} />
        </dl>

        <div className={styles.timeline}>
          {auditLogs.map(log => {
            const justificativa = log.changes?.find(c => c.field === 'Justificativa')?.newValue
            const outrasMudancas = log.changes?.filter(c => c.field !== 'Justificativa' && c.field !== 'Status') ?? []
            return (
              <div className={styles.timelineItem} key={log.id}>
                <span className={`${styles.timelineDot} ${styles[ACAO_DOT[log.action]] ?? ''}`} />
                <div>
                  <p className={styles.timelineText}>
                    {ACAO_LABEL[log.action] ?? log.action} <strong>{log.actionByName}</strong>
                  </p>
                  <p className={styles.timelineMeta}>{new Date(log.occurredAt).toLocaleString('pt-BR')}</p>
                  {justificativa && <p className={styles.motivo}>Motivo: {justificativa}</p>}
                  {outrasMudancas.length > 0 && (
                    <ul className={styles.changesList}>
                      {outrasMudancas.map((c, i) => (
                        <li key={i}>{c.field}: {c.oldValue ?? '—'} → {c.newValue ?? '—'}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {(n.status === 'Pendente' || n.status === 'Recusado') && (
          <div className={styles.actions}>
            {podeCriar && (
              <>
                <Button variant="secondary" onClick={() => navigate(`/nfe/${id}/editar`)}>
                  {n.status === 'Recusado' ? 'Editar e reenviar' : 'Editar'}
                </Button>
                <Button variant="danger" onClick={() => setExcluirConf(true)}>Excluir</Button>
              </>
            )}
            {podeProcessar && n.status === 'Pendente' && (
              <>
                <Button variant="danger" onClick={() => setRecusando(true)}>Recusar</Button>
                <Button variant="primary" disabled={processando} onClick={() => setLancarConf(true)}>
                  {processando ? 'Lançando...' : 'Lançar'}
                </Button>
              </>
            )}
          </div>
        )}

      </div>

      {recusando && (
        <RecusarNfeModal
          numero={`Nº ${String(n.nfeRequestNumber).padStart(4, '0')}`}
          onClose={() => setRecusando(false)}
          onConfirm={handleRecusarConfirm}
        />
      )}

      <ConfirmModal
        open={lancarConf}
        title="Confirmar lançamento?"
        message="Confirmar lançamento desta solicitação de NFE?"
        confirmLabel="Lançar"
        loading={processando}
        onConfirm={confirmarLancar}
        onCancel={() => setLancarConf(false)}
      />

      <ConfirmModal
        open={excluirConf}
        title="Excluir solicitação?"
        message="Excluir esta solicitação de NFE? Não pode ser desfeito."
        confirmLabel="Excluir"
        danger
        loading={excluindo}
        onConfirm={confirmarExcluir}
        onCancel={() => setExcluirConf(false)}
      />

      <Toast message={acaoErro} tone="error" onClose={() => setAcaoErro(null)} />
    </div>
  )
}
