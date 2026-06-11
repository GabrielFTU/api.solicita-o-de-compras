import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { formatarMoedaBR } from '../utils/recibos'
import styles from './Recibos.module.css'

function IconSearch() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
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

  const [recibos,   setRecibos]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [erro,      setErro]      = useState(null)
  const [busca,     setBusca]     = useState('')
  const [excluindo, setExcluindo] = useState(null)
  const [toast,     setToast]     = useState(location.state?.toast ?? null)

  useEffect(() => { document.title = 'Recibos | Fluvimar' }, [])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    api.get('/api/receipts', { params: { page: 1, pageSize: 200 } })
      .then(res => setRecibos(res.data.items ?? res.data))
      .catch(() => setErro('Erro ao carregar recibos.'))
      .finally(() => setLoading(false))
  }, [])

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

  async function handleExcluir(e, r) {
    e.stopPropagation()
    if (!window.confirm(`Excluir recibo Nº ${String(r.receiptNumber).padStart(4, '0')}? Não pode ser desfeito.`)) return
    setExcluindo(r.id)
    try {
      await api.delete(`/api/receipts/${r.id}`)
      setRecibos(prev => prev.filter(x => x.id !== r.id))
    } catch {
      alert('Erro ao excluir recibo.')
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
          <Link to="/recibos/novo" className={styles.btnNova}>+ Novo Recibo</Link>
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
            ? <button type="button" className={styles.emptyLink} onClick={() => setBusca('')}>Limpar busca</button>
            : podeCriar && <Link to="/recibos/novo" className={styles.emptyLink}>Criar primeiro recibo →</Link>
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
                    {podeEditar && (
                      <button
                        className={styles.link}
                        onClick={() => navigate(`/recibos/${r.id}/editar`)}
                      >
                        Editar
                      </button>
                    )}
                    {podeExcluir && (
                      <button
                        className={`${styles.link} ${styles.linkPerigo}`}
                        onClick={e => handleExcluir(e, r)}
                        disabled={excluindo === r.id}
                      >
                        {excluindo === r.id ? '...' : 'Excluir'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  )
}
