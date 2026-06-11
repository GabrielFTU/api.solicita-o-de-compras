import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import styles from './Kanban.module.css'

// ── Configuração de colunas ───────────────────────
const COLUNAS = [
  { status: 'Solicitado',          label: 'Solicitado',       cor: '#3b82f6' },
  { status: 'EmCotacao',           label: 'Em Cotação',       cor: '#f59e0b' },
  { status: 'AguardandoEntrega',   label: 'Aguard. Entrega',  cor: '#8b5cf6' },
  { status: 'EntregueParcia',      label: 'Entregue Parcial', cor: '#f97316' },
  { status: 'EntregueNaoConforme', label: 'Não Conforme',     cor: '#ef4444' },
  { status: 'EntregueOk',          label: 'Entregue OK',      cor: '#10b981' },
  { status: 'TotalmenteAtendido',  label: 'Atendido',         cor: '#22c55e' },
]

// ── Card de solicitação ───────────────────────────
function KanbanCard({ s }) {
  const primeiroItem = s.items?.[0]
  const extrasCount  = (s.items?.length ?? 0) - 1

  return (
    <Link to={`/solicitacao/${s.id}`} className={styles.card}>
      <div className={styles.cardHead}>
        <span className={styles.cardNum}>{s.requestNumber}</span>
        <span className={styles.cardDate}>
          {new Date(s.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
        </span>
      </div>

      <p className={styles.cardProduct}>
        {primeiroItem?.productName ?? '—'}
      </p>
      {extrasCount > 0 && (
        <span className={styles.cardExtra}>+{extrasCount} {extrasCount === 1 ? 'item' : 'itens'}</span>
      )}

      <div className={styles.cardFooter}>
        <div className={styles.cardMeta}>
          <span className={styles.cardAlmox}>{s.almoxarifadoName}</span>
        </div>
        <div className={styles.cardRequester}>
          <div className={styles.avatar}>{s.requesterName?.charAt(0).toUpperCase()}</div>
          <span>{s.requesterName}</span>
        </div>
      </div>
    </Link>
  )
}

function KanbanColuna({ coluna, cards }) {
  return (
    <div className={styles.coluna}>
      <div className={styles.colunaHead} style={{ '--cor': coluna.cor }}>
        <div className={styles.colunaIndicador} style={{ background: coluna.cor }} />
        <span className={styles.colunaLabel}>{coluna.label}</span>
        <span className={styles.colunaCount}>{cards.length}</span>
      </div>

      <div className={styles.colunaBody}>
        {cards.length === 0 ? (
          <div className={styles.vazio}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={styles.vazioCon}>
              <circle cx="12" cy="12" r="10" /><path d="M8 12l3 3 5-5" />
            </svg>
            <span>Sem pedidos aqui</span>
          </div>
        ) : (
          cards.map(s => <KanbanCard key={s.id} s={s} />)
        )}
      </div>
    </div>
  )
}

export default function Kanban() {
  const { user }       = useAuth()
  const [solicitacoes, setSolicitacoes] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [erro,         setErro]         = useState(null)
  const [busca,        setBusca]        = useState('')

  const podeVerKanban = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  if (!podeVerKanban) return <Navigate to="/" replace />

  useEffect(() => {
    api.get('/api/purchase-requests', { params: { page: 1, pageSize: 500 } })
      .then(res => setSolicitacoes(res.data.items ?? res.data))
      .catch(() => setErro('Erro ao carregar solicitações.'))
      .finally(() => setLoading(false))
  }, [])

  const filtradas = solicitacoes.filter(s => {
    if (!busca) return true
    const q = busca.toLowerCase()
    return (
      s.requestNumber?.toLowerCase().includes(q) ||
      s.requesterName?.toLowerCase().includes(q) ||
      s.almoxarifadoName?.toLowerCase().includes(q) ||
      s.items?.some(i => i.productName?.toLowerCase().includes(q))
    )
  })

  useEffect(() => { document.title = 'Kanban | Fluvimar' }, [])

  const total     = solicitacoes.length
  const abertos   = solicitacoes.filter(s =>
    ['Solicitado', 'EmCotacao', 'AguardandoEntrega'].includes(s.status)
  ).length
  const atendidos = solicitacoes.filter(s => s.status === 'TotalmenteAtendido').length

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Kanban</h1>
          {!loading && (
            <p className={styles.subtitle}>{total} solicitações · {abertos} em aberto · {atendidos} atendidas</p>)}
        </div>
        <div className={styles.headerRight}>
          <div className={styles.searchWrap}>
            <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              className={styles.searchInput}
              placeholder="Filtrar..."
              value={busca}
              onChange={e => setBusca(e.target.value)}/>
            {busca && <button className={styles.clearBtn} onClick={() => setBusca('')}>×</button>}
          </div>
        </div>
      </div>

      {/* Estados */}
      {loading && <p className={styles.info}>Carregando...</p>}
      {erro    && <p className={styles.erroMsg}>{erro}</p>}

      {!loading && !erro && (
        <div className={styles.boardWrap}>
          <div className={styles.board}>
            {COLUNAS.map(col => (
              <KanbanColuna
                key={col.status}
                coluna={col}
                cards={filtradas.filter(s => s.status === col.status)}
              />
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
