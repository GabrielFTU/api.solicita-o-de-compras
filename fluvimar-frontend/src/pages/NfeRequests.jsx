import { useEffect, useState } from 'react'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import RecusarNfeModal from '../components/RecusarNfeModal'
import Button from '../components/Button'
import Badge from '../components/Badge'
import styles from './NfeRequests.module.css'

const STATUS_LABEL = { Pendente: 'Pendente', Lancado: 'Lançado', Recusado: 'Recusado' }
const STATUS_TONE  = { Pendente: 'warning', Lancado: 'success', Recusado: 'danger' }

const PRIORITY_LABEL = { MuitoBaixa: 'Muito baixa', Baixa: 'Baixa', Normal: 'Normal', Alta: 'Alta', Urgente: 'Urgente' }
const PRIORITY_TONE  = { MuitoBaixa: 'neutral', Baixa: 'info', Normal: 'success', Alta: 'orange', Urgente: 'danger' }

const TABS = [
  { key: '', label: 'Todas' },
  { key: 'Pendente', label: 'Pendentes' },
  { key: 'Lancado', label: 'Lançadas' },
  { key: 'Recusado', label: 'Recusadas' },
]

export default function NfeRequests() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (!hasPerm(user, PERMS.CRIAR_NFE) && !hasPerm(user, PERMS.LANCAR_NFE) && !hasPerm(user, PERMS.VISUALIZAR_NFE_FINANCEIRO))
    return <Navigate to="/" replace />

  const podeVerTodas = hasPerm(user, PERMS.CRIAR_NFE) || hasPerm(user, PERMS.LANCAR_NFE)
  const podeCriar     = hasPerm(user, PERMS.CRIAR_NFE)
  const podeProcessar = hasPerm(user, PERMS.LANCAR_NFE)

  const [itens,      setItens]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [erro,       setErro]       = useState(null)
  const [tab,        setTab]        = useState(podeVerTodas ? '' : 'Lancado')
  const [processando,setProcessando]= useState(null)
  const [recusando,  setRecusando]  = useState(null)
  const [toast,      setToast]      = useState(location.state?.toast ?? null)

  useEffect(() => { document.title = 'Lançamento de NFE | Fluvimar' }, [])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  function carregar() {
    setLoading(true)
    api.get('/api/nfe-requests', { params: { status: tab || undefined, page: 1, pageSize: 200 } })
      .then(res => setItens(res.data.items ?? res.data))
      .catch(() => setErro('Erro ao carregar solicitações de NFE.'))
      .finally(() => setLoading(false))
  }

  useEffect(carregar, [tab])

  async function handleLancar(e, n) {
    e.stopPropagation()
    if (!window.confirm(`Confirmar lançamento da solicitação Nº ${String(n.nfeRequestNumber).padStart(4, '0')}?`)) return
    setProcessando(n.id)
    try {
      await api.patch(`/api/nfe-requests/${n.id}/lancar`)
      carregar()
    } catch (err) {
      alert(err.response?.data?.message || 'Erro ao lançar solicitação.')
    } finally {
      setProcessando(null)
    }
  }

  async function handleRecusarConfirm(justificativa) {
    await api.patch(`/api/nfe-requests/${recusando.id}/recusar`, { justificativa })
    setRecusando(null)
    carregar()
  }

  async function handleExcluir(e, n) {
    e.stopPropagation()
    if (!window.confirm(`Excluir solicitação Nº ${String(n.nfeRequestNumber).padStart(4, '0')}? Não pode ser desfeito.`)) return
    try {
      await api.delete(`/api/nfe-requests/${n.id}`)
      setItens(prev => prev.filter(x => x.id !== n.id))
    } catch {
      alert('Erro ao excluir solicitação.')
    }
  }

  return (
    <div className={styles.container}>

      {toast && <div className={styles.toast}>{toast}</div>}

      <div className={styles.header}>
        <div>
          <h1>Lançamento de NFE</h1>
          {!loading && <p className={styles.subtitle}>{itens.length} solicitaç{itens.length !== 1 ? 'ões' : 'ão'}</p>}
        </div>
        {podeCriar && <Button to="/nfe/novo">+ Nova Solicitação</Button>}
      </div>

      {podeVerTodas && (
        <div className={styles.tabs}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {loading && <p className={styles.info}>Carregando...</p>}
      {erro    && <p className={styles.erro}>{erro}</p>}

      {!loading && !erro && itens.length === 0 && (
        <div className={styles.empty}>
          <p>Nenhuma solicitação encontrada.</p>
          {podeCriar && <Button variant="link" to="/nfe/novo" className={styles.emptyLink}>Criar primeira solicitação →</Button>}
        </div>
      )}

      {!loading && !erro && itens.length > 0 && (
        <div className={styles.tabelaWrap}>
          <table className={styles.tabela}>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data/Hora</th>
                <th>Tipo</th>
                <th>Fornecedor</th>
                <th>Prioridade</th>
                <th>Vínculo</th>
                <th>Status</th>
                <th>Solicitante</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {itens.map(n => (
                <tr key={n.id} className={styles.clickableRow} onClick={() => navigate(`/nfe/${n.id}`)}>
                  <td className={styles.num}>{String(n.nfeRequestNumber).padStart(4, '0')}</td>
                  <td className={styles.muted}>{new Date(n.createdAt).toLocaleString('pt-BR')}</td>
                  <td>{n.tipoLancamento === 'Nfe' ? `NFE ${n.nfeNumero ?? ''}` : 'Outro'}</td>
                  <td>{n.fornecedor}</td>
                  <td><Badge label={PRIORITY_LABEL[n.prioridade] ?? n.prioridade} cls={n.prioridade} map={PRIORITY_CLASS} /></td>
                  <td className={styles.muted}>{n.purchaseRequestNumber ?? '—'}</td>
                  <td><Badge label={STATUS_LABEL[n.status] ?? n.status} cls={n.status} map={STATUS_CLASS} /></td>
                  <td className={styles.muted}>{n.requestedByName}</td>
                  <td className={styles.acoes} onClick={e => e.stopPropagation()}>
                    {n.status === 'Pendente' && podeProcessar && (
                      <>
                        <button className={styles.link} disabled={processando === n.id} onClick={e => handleLancar(e, n)}>
                          {processando === n.id ? '...' : 'Lançar'}
                        </button>
                        <button className={`${styles.link} ${styles.linkPerigo}`} onClick={e => { e.stopPropagation(); setRecusando(n) }}>
                          Recusar
                        </button>
                      </>
                    )}
                    {n.status === 'Pendente' && podeCriar && (
                      <>
                        <button className={styles.link} onClick={e => { e.stopPropagation(); navigate(`/nfe/${n.id}/editar`) }}>
                          Editar
                        </button>
                        <button className={`${styles.link} ${styles.linkPerigo}`} onClick={e => handleExcluir(e, n)}>
                          Excluir
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {recusando && (
        <RecusarNfeModal
          numero={`Nº ${String(recusando.nfeRequestNumber).padStart(4, '0')}`}
          onClose={() => setRecusando(null)}
          onConfirm={handleRecusarConfirm}
        />
      )}

    </div>
  )
}
