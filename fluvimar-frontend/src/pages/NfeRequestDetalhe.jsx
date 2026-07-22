import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import RecusarNfeModal from '../components/RecusarNfeModal'
import styles from './NfeRequestDetalhe.module.css'

const STATUS_LABEL = { Pendente: 'Pendente', Lancado: 'Lançado', Recusado: 'Recusado' }
const STATUS_CLASS = { Pendente: 'pendente', Lancado: 'lancado', Recusado: 'recusado' }
const PRIORITY_LABEL = { MuitoBaixa: 'Muito baixa', Baixa: 'Baixa', Normal: 'Normal', Alta: 'Alta', Urgente: 'Urgente' }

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
  const [loading,     setLoading]     = useState(true)
  const [erro,        setErro]        = useState(null)
  const [processando, setProcessando] = useState(false)
  const [recusando,   setRecusando]   = useState(false)

  useEffect(() => { document.title = 'Solicitação de NFE | Fluvimar' }, [])

  function carregar() {
    setLoading(true)
    api.get(`/api/nfe-requests/${id}`)
      .then(res => setN(res.data))
      .catch(() => setErro('Erro ao carregar solicitação.'))
      .finally(() => setLoading(false))
  }

  useEffect(carregar, [id])

  async function handleLancar() {
    if (!window.confirm('Confirmar lançamento desta solicitação de NFE?')) return
    setProcessando(true)
    try {
      await api.patch(`/api/nfe-requests/${id}/lancar`)
      carregar()
    } catch (err) {
      alert(err.response?.data?.message || 'Erro ao lançar solicitação.')
    } finally {
      setProcessando(false)
    }
  }

  async function handleRecusarConfirm(justificativa) {
    await api.patch(`/api/nfe-requests/${id}/recusar`, { justificativa })
    setRecusando(false)
    carregar()
  }

  async function handleExcluir() {
    if (!window.confirm('Excluir esta solicitação de NFE? Não pode ser desfeito.')) return
    try {
      await api.delete(`/api/nfe-requests/${id}`)
      navigate('/nfe', { state: { toast: 'Solicitação excluída.' } })
    } catch {
      alert('Erro ao excluir solicitação.')
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>
  if (erro || !n) return <div className={styles.page}><p className={styles.erro}>{erro ?? 'Solicitação não encontrada.'}</p></div>

  return (
    <div className={styles.page}>
      <div className={styles.card}>

        <div className={styles.topRow}>
          <Link to="/nfe" className={styles.voltar}>← Voltar</Link>
          <span className={`${styles.badge} ${styles[STATUS_CLASS[n.status] ?? '']}`}>
            {STATUS_LABEL[n.status] ?? n.status}
          </span>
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
          <div className={styles.timelineItem}>
            <span className={styles.timelineDot} />
            <div>
              <p className={styles.timelineText}>Solicitado por <strong>{n.requestedByName}</strong></p>
              <p className={styles.timelineMeta}>{new Date(n.createdAt).toLocaleString('pt-BR')}</p>
            </div>
          </div>

          {n.status === 'Lancado' && (
            <div className={styles.timelineItem}>
              <span className={`${styles.timelineDot} ${styles.dotSuccess}`} />
              <div>
                <p className={styles.timelineText}>Lançado por <strong>{n.processedByName}</strong></p>
                <p className={styles.timelineMeta}>{new Date(n.processedAt).toLocaleString('pt-BR')}</p>
              </div>
            </div>
          )}

          {n.status === 'Recusado' && (
            <div className={styles.timelineItem}>
              <span className={`${styles.timelineDot} ${styles.dotDanger}`} />
              <div>
                <p className={styles.timelineText}>Recusado por <strong>{n.processedByName}</strong></p>
                <p className={styles.timelineMeta}>{new Date(n.processedAt).toLocaleString('pt-BR')}</p>
                <p className={styles.motivo}>Motivo: {n.justificativaRecusa}</p>
              </div>
            </div>
          )}
        </div>

        {n.status === 'Pendente' && (
          <div className={styles.actions}>
            {podeCriar && (
              <>
                <button className={styles.btnSecundario} onClick={() => navigate(`/nfe/${id}/editar`)}>Editar</button>
                <button className={styles.btnPerigo} onClick={handleExcluir}>Excluir</button>
              </>
            )}
            {podeProcessar && (
              <>
                <button className={styles.btnPerigo} onClick={() => setRecusando(true)}>Recusar</button>
                <button className={styles.btnPrimario} disabled={processando} onClick={handleLancar}>
                  {processando ? 'Lançando...' : 'Lançar'}
                </button>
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
    </div>
  )
}
