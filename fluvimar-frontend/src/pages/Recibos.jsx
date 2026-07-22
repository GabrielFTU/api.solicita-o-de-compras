import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { formatarMoedaBR, imprimirRecibo } from '../utils/recibos'
import Button from '../components/Button'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import styles from './Recibos.module.css'

function IconSearch() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function IconDots() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/>
    </svg>
  )
}
function IconPrinter() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9"/>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
      <rect x="6" y="14" width="12" height="8"/>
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

export default function Recibos() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()

  if (!hasPerm(user, PERMS.GERENCIAR_RECIBOS)) return <Navigate to="/" replace />

  const podeCriar   = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const podeEditar  = podeCriar
  const podeExcluir = podeCriar

  const [recibos,    setRecibos]    = useState([])
  const [empresa,    setEmpresa]    = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [erro,       setErro]       = useState(null)
  const [busca,      setBusca]      = useState('')
  const [excluindo,  setExcluindo]  = useState(null)
  const [imprimindo, setImprimindo] = useState(null)
  const [excluirConf,setExcluirConf]= useState(null)
  const [acaoErro,   setAcaoErro]   = useState(null)
  const [toast,      setToast]      = useState(location.state?.toast ?? null)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [menuPos,    setMenuPos]    = useState(null)

  useEffect(() => { document.title = 'Recibos | Fluvimar' }, [])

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

  useEffect(() => {
    Promise.all([
      api.get('/api/receipts', { params: { page: 1, pageSize: 200 } }),
      api.get('/api/company-settings'),
    ])
      .then(([rRes, eRes]) => { setRecibos(rRes.data.items ?? rRes.data); setEmpresa(eRes.data) })
      .catch(() => setErro('Erro ao carregar recibos.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleImprimir(e, r) {
    e.stopPropagation()
    closeMenu()
    setImprimindo(r.id)
    try {
      await imprimirRecibo(r, empresa)
    } finally {
      setImprimindo(null)
    }
  }

  const filtrados = recibos.filter(r => {
    if (!busca) return true
    const q = busca.toLowerCase()
    return (
      String(r.receiptNumber).includes(q) ||
      r.emitterName?.toLowerCase().includes(q) ||
      r.document?.includes(q) ||
      r.referringTo?.toLowerCase().includes(q)
    )
  })

  function pedirExcluir(e, r) {
    e.stopPropagation()
    closeMenu()
    setExcluirConf(r)
  }

  async function confirmarExcluir() {
    const r = excluirConf
    setExcluindo(r.id)
    try {
      await api.delete(`/api/receipts/${r.id}`)
      setRecibos(prev => prev.filter(x => x.id !== r.id))
      setExcluirConf(null)
    } catch {
      setAcaoErro('Erro ao excluir recibo.')
    } finally {
      setExcluindo(null)
    }
  }

  const total     = recibos.length
  const totalVal  = filtrados.reduce((s, r) => s + (r.amount ?? 0), 0)
  const hasFilter = Boolean(busca)

  return (
    <div className={styles.container}>

      {toast && <div className={styles.toast}>{toast}</div>}

      {/* Cabeçalho */}
      <div className={styles.header}>
        <div>
          <h1>Recibos</h1>
          {!loading && (
            <p className={styles.subtitle}>
              {total} recibo{total !== 1 ? 's' : ''}
              {filtrados.length > 0 && ` · Total: R$ ${formatarMoedaBR(totalVal)}`}
            </p>
          )}
        </div>
        {podeCriar && (
          <Button to="/recibos/novo">+ Novo Recibo</Button>
        )}
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon}><IconSearch /></span>
          <input
            className={styles.searchInput}
            placeholder="Buscar por emitente, documento, referência..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
          />
          {busca && (
            <button className={styles.clearBtn} onClick={() => setBusca('')}>×</button>
          )}
        </div>
      </div>

      {/* Conteúdo */}
      {loading && <p className={styles.info}>Carregando...</p>}
      {erro    && <p className={styles.erro}>{erro}</p>}

      {!loading && !erro && filtrados.length === 0 && (
        <div className={styles.empty}>
          <p>{hasFilter ? 'Nenhum resultado para a busca.' : 'Nenhum recibo encontrado.'}</p>
          {hasFilter
            ? <Button variant="link" className={styles.emptyLink} onClick={() => setBusca('')}>Limpar busca</Button>
            : podeCriar && <Button variant="link" to="/recibos/novo" className={styles.emptyLink}>Criar primeiro recibo →</Button>
          }
        </div>
      )}

      {/* Tabela */}
      {!loading && !erro && filtrados.length > 0 && (
        <div className={styles.tabelaWrap}>
          <table className={styles.tabela}>
            <colgroup>
              <col style={{ width: '6%' }} />
              <col style={{ width: '9%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '26%' }} />
              <col style={{ width: '12%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data</th>
                <th>Emitente</th>
                <th>CPF / CNPJ</th>
                <th>Valor</th>
                <th>Referente a</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(r => (
                <tr
                  key={r.id}
                  className={styles.clickableRow}
                  onClick={() => navigate(`/recibos/${r.id}`)}
                >
                  <td className={styles.num}>{String(r.receiptNumber).padStart(4, '0')}</td>
                  <td className={styles.muted}>{new Date(r.issuedAt).toLocaleDateString('pt-BR')}</td>
                  <td>{r.emitterName}</td>
                  <td className={styles.muted}>{r.document}</td>
                  <td className={styles.valor}>R$&nbsp;{formatarMoedaBR(r.amount)}</td>
                  <td className={styles.muted} title={r.referringTo}>{r.referringTo}</td>
                  <td className={styles.acoes} onClick={e => e.stopPropagation()}>
                    <div className={styles.menuWrap} data-menu-id={r.id}>
                      <button
                        type="button"
                        className={styles.btnMenu}
                        onClick={e => toggleMenu(e, r.id)}
                        title="Mais ações"
                        aria-haspopup="true"
                        aria-expanded={openMenuId === r.id}
                      >
                        <IconDots />
                      </button>
                      {openMenuId === r.id && menuPos && createPortal(
                        <div
                          className={styles.menuDropdown}
                          data-menu-id={r.id}
                          style={{ position: 'fixed', top: menuPos.top, right: menuPos.right }}
                          role="menu"
                        >
                          <button type="button" className={styles.menuItem} role="menuitem" disabled={imprimindo === r.id} onClick={e => handleImprimir(e, r)}>
                            <IconPrinter /> {imprimindo === r.id ? 'Imprimindo...' : 'Imprimir'}
                          </button>
                          {podeEditar && (
                            <button type="button" className={styles.menuItem} role="menuitem" onClick={() => { closeMenu(); navigate(`/recibos/${r.id}/editar`) }}>
                              <IconPencil /> Editar
                            </button>
                          )}
                          {podeExcluir && (
                            <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" disabled={excluindo === r.id} onClick={e => pedirExcluir(e, r)}>
                              <IconTrash /> {excluindo === r.id ? 'Excluindo...' : 'Excluir'}
                            </button>
                          )}
                        </div>,
                        document.body
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={!!excluirConf}
        title="Excluir recibo?"
        message={excluirConf && `Excluir recibo Nº ${String(excluirConf.receiptNumber).padStart(4, '0')}? Não pode ser desfeito.`}
        confirmLabel="Excluir"
        danger
        loading={!!excluindo}
        onConfirm={confirmarExcluir}
        onCancel={() => setExcluirConf(null)}
      />

      <Toast message={acaoErro} tone="error" onClose={() => setAcaoErro(null)} />

    </div>
  )
}
