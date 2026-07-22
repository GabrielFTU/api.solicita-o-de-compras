import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import RecusarNfeModal from '../components/RecusarNfeModal'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import Button from '../components/Button'
import Badge from '../components/Badge'
import styles from './NfeRequests.module.css'

function IconDots() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/>
    </svg>
  )
}
function IconCheck() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}
function IconX() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  )
}
function IconPencil() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
    </svg>
  )
}
function IconTrash() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  )
}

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
  const [lancarConf, setLancarConf] = useState(null)
  const [excluirConf,setExcluirConf]= useState(null)
  const [excluindo,  setExcluindo]  = useState(false)
  const [acaoErro,   setAcaoErro]   = useState(null)
  const [toast,      setToast]      = useState(location.state?.toast ?? null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [menuPos,    setMenuPos]    = useState(null)

  useEffect(() => { document.title = 'Lançamento de NFE | Fluvimar' }, [])

  function toggleMenu(e, id) {
    if (openMenuId === id) { setOpenMenuId(null); setMenuPos(null); return }
    const rect = e.currentTarget.getBoundingClientRect()
    setMenuPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right })
    setOpenMenuId(id)
  }

  function closeMenu() { setOpenMenuId(null); setMenuPos(null) }

  useEffect(() => {
    if (!openMenuId) return
    function handleClickOutside(e) {
      if (!e.target.closest(`[data-menu-id="${openMenuId}"]`)) closeMenu()
    }
    function handleEscape(e) { if (e.key === 'Escape') closeMenu() }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('scroll', closeMenu, true)
    window.addEventListener('resize', closeMenu)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('scroll', closeMenu, true)
      window.removeEventListener('resize', closeMenu)
    }
  }, [openMenuId])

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

  function pedirLancar(e, n) {
    e.stopPropagation()
    closeMenu()
    setLancarConf(n)
  }

  async function confirmarLancar() {
    const n = lancarConf
    setProcessando(n.id)
    try {
      await api.patch(`/api/nfe-requests/${n.id}/lancar`)
      setLancarConf(null)
      carregar()
    } catch (err) {
      setAcaoErro(err.response?.data?.message || 'Erro ao lançar solicitação.')
      setLancarConf(null)
    } finally {
      setProcessando(null)
    }
  }

  async function handleRecusarConfirm(justificativa) {
    await api.patch(`/api/nfe-requests/${recusando.id}/recusar`, { justificativa })
    setRecusando(null)
    carregar()
  }

  function pedirExcluir(e, n) {
    e.stopPropagation()
    closeMenu()
    setExcluirConf(n)
  }

  async function confirmarExcluir() {
    const n = excluirConf
    setExcluindo(true)
    try {
      await api.delete(`/api/nfe-requests/${n.id}`)
      setItens(prev => prev.filter(x => x.id !== n.id))
      setExcluirConf(null)
    } catch {
      setAcaoErro('Erro ao excluir solicitação.')
    } finally {
      setExcluindo(false)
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
                  <td>
                    <Badge tone={PRIORITY_TONE[n.prioridade] ?? 'neutral'} solid={n.prioridade === 'Urgente'}>
                      {PRIORITY_LABEL[n.prioridade] ?? n.prioridade}
                    </Badge>
                  </td>
                  <td className={styles.muted}>{n.purchaseRequestNumber ?? '—'}</td>
                  <td>
                    <Badge tone={STATUS_TONE[n.status] ?? 'neutral'}>{STATUS_LABEL[n.status] ?? n.status}</Badge>
                  </td>
                  <td className={styles.muted}>{n.requestedByName}</td>
                  <td className={styles.acoes} onClick={e => e.stopPropagation()}>
                    {(() => {
                      const podeLancarOuRecusar = n.status === 'Pendente' && podeProcessar
                      const podeEditarOuExcluir = (n.status === 'Pendente' || n.status === 'Recusado') && podeCriar
                      if (!podeLancarOuRecusar && !podeEditarOuExcluir) return null
                      return (
                        <div className={styles.menuWrap} data-menu-id={n.id}>
                          <button
                            type="button"
                            className={styles.btnMenu}
                            onClick={e => toggleMenu(e, n.id)}
                            title="Mais ações"
                            aria-haspopup="true"
                            aria-expanded={openMenuId === n.id}
                          >
                            <IconDots />
                          </button>
                          {openMenuId === n.id && menuPos && createPortal(
                            <div
                              className={styles.menuDropdown}
                              data-menu-id={n.id}
                              style={{ position: 'fixed', top: menuPos.top, right: menuPos.right }}
                              role="menu"
                            >
                              {podeLancarOuRecusar && (
                                <button type="button" className={styles.menuItem} role="menuitem" disabled={processando === n.id} onClick={e => pedirLancar(e, n)}>
                                  <IconCheck /> {processando === n.id ? 'Lançando...' : 'Lançar'}
                                </button>
                              )}
                              {podeLancarOuRecusar && (
                                <button type="button" className={styles.menuItem} role="menuitem" onClick={() => { setRecusando(n); closeMenu() }}>
                                  <IconX /> Recusar
                                </button>
                              )}
                              {podeLancarOuRecusar && podeEditarOuExcluir && <div className={styles.menuDivider} />}
                              {podeEditarOuExcluir && (
                                <button type="button" className={styles.menuItem} role="menuitem" onClick={() => { closeMenu(); navigate(`/nfe/${n.id}/editar`) }}>
                                  <IconPencil /> {n.status === 'Recusado' ? 'Editar e reenviar' : 'Editar'}
                                </button>
                              )}
                              {podeEditarOuExcluir && (
                                <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" onClick={e => pedirExcluir(e, n)}>
                                  <IconTrash /> Excluir
                                </button>
                              )}
                            </div>,
                            document.body
                          )}
                        </div>
                      )
                    })()}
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

      <ConfirmModal
        open={!!lancarConf}
        title="Confirmar lançamento?"
        message={lancarConf && `Confirmar lançamento da solicitação Nº ${String(lancarConf.nfeRequestNumber).padStart(4, '0')}?`}
        confirmLabel="Lançar"
        loading={!!processando}
        onConfirm={confirmarLancar}
        onCancel={() => setLancarConf(null)}
      />

      <ConfirmModal
        open={!!excluirConf}
        title="Excluir solicitação?"
        message={excluirConf && `Excluir solicitação Nº ${String(excluirConf.nfeRequestNumber).padStart(4, '0')}? Não pode ser desfeito.`}
        confirmLabel="Excluir"
        danger
        loading={excluindo}
        onConfirm={confirmarExcluir}
        onCancel={() => setExcluirConf(null)}
      />

      <Toast message={acaoErro} tone="error" onClose={() => setAcaoErro(null)} />

    </div>
  )
}
