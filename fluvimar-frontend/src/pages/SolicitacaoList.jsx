import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { lerRascunho, descartarRascunho } from '../utils/rascunhoSolicitacao'
import Button from '../components/Button'
import Badge from '../components/Badge'
import styles from './SolicitacaoList.module.css'

const STATUS_LABEL = {
  Solicitado:          'Solicitado',
  EmCotacao:           'Em Cotação',
  AguardandoEntrega:   'Aguard. Entrega',
  EntregueOk:          'Entregue OK',
  EntregueParcia:      'Entregue Parcial',
  EntregueNaoConforme: 'Não Conforme',
  TotalmenteAtendido:  'Atendido',
  Recusado:            'Recusado',
}
const STATUS_TONE = {
  Solicitado:          'info',
  EmCotacao:           'warning',
  AguardandoEntrega:   'violet',
  EntregueOk:          'success',
  EntregueParcia:      'orange',
  EntregueNaoConforme: 'danger',
  TotalmenteAtendido:  'success',
  Recusado:            'danger',
}
const TONE_DOT = {
  info:    '#3b82f6',
  warning: '#f59e0b',
  violet:  '#8b5cf6',
  success: '#10b981',
  orange:  '#f97316',
  danger:  '#ef4444',
}

function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}
function IconGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  )
}
function IconSearch() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function SolicitacaoCard({ s }) {
  const tone = STATUS_TONE[s.status] ?? 'neutral'
  return (
    <Link to={`/solicitacao/${s.id}`} className={styles.card}>
      <div className={styles.cardAccent} style={{ background: TONE_DOT[tone] ?? '#9ca3af' }} />
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <span className={styles.cardNum}>{s.requestNumber}</span>
          <Badge tone={tone}>{STATUS_LABEL[s.status] ?? s.status}</Badge>
        </div>
        <h3 className={styles.cardTitle}>{s.items?.[0]?.productName ?? '—'}</h3>
        {s.items?.length > 1 && (
          <span className={styles.cardMoreItems}>+{s.items.length - 1} {s.items.length - 1 === 1 ? 'item' : 'itens'}</span>
        )}
        <p className={styles.cardAlmox}>{s.almoxarifadoName}</p>
        <div className={styles.cardMeta}>
          <span>{s.requesterName}</span>
          <span className={styles.cardDot}>·</span>
          <span>{s.items?.length ?? 0} {s.items?.length === 1 ? 'item' : 'itens'}</span>
        </div>
      </div>
      <div className={styles.cardFooter}>
        <span>{new Date(s.createdAt).toLocaleDateString('pt-BR')}</span>
        <span className={styles.cardArrow}>Ver →</span>
      </div>
    </Link>
  )
}

export default function SolicitacaoList() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const [solicitacoes, setSolicitacoes] = useState([])
  const [loading, setLoading]           = useState(true)
  const [erro, setErro]                 = useState(null)
  const [busca, setBusca]               = useState('')
  const [filtroStatus, setFiltroStatus] = useState([])
  const [view, setView]   = useState(() => localStorage.getItem('fluvimar_view') || 'table')
  const [toast, setToast] = useState(location.state?.toast ?? null)
  const [rascunho, setRascunho] = useState(() => lerRascunho())

  function toggleStatus(st) {
    setFiltroStatus(prev => prev.includes(st) ? prev.filter(s => s !== st) : [...prev, st])
  }

  function continuarRascunho() {
    navigate('/nova', { state: { restoreDraft: true } })
  }

  function descartarRascunhoPendente() {
    descartarRascunho()
    setRascunho(null)
  }

  useEffect(() => { document.title = 'Solicitações | Fluvimar' }, [])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    api.get('/api/purchase-requests', { params: { page: 1, pageSize: 200 } })
      .then(res => setSolicitacoes(res.data.items ?? res.data))
      .catch(() => setErro('Erro ao carregar solicitações.'))
      .finally(() => setLoading(false))
  }, [])

  function changeView(v) {
    setView(v)
    localStorage.setItem('fluvimar_view', v)
  }

  const filtradas = solicitacoes.filter(s => {
    if (filtroStatus.length > 0 && !filtroStatus.includes(s.status)) return false
    if (!busca) return true
    const q = busca.toLowerCase()
    return (
      s.requestNumber?.toLowerCase().includes(q) ||
      s.supplier?.toLowerCase().includes(q) ||
      s.requesterName?.toLowerCase().includes(q) ||
      s.almoxarifadoName?.toLowerCase().includes(q) ||
      s.items?.some(i => i.productName?.toLowerCase().includes(q))
    )
  })
  const hasFilter = busca || filtroStatus.length > 0

  // stats rápidas
  const total     = solicitacoes.length
  const abertos   = solicitacoes.filter(s => ['Solicitado','EmCotacao','AguardandoEntrega'].includes(s.status)).length
  const atendidos = solicitacoes.filter(s => s.status === 'TotalmenteAtendido').length

  return (
    <div className={styles.container}>

      {toast && <div className={styles.toast}>{toast}</div>}

      {/* Aviso de rascunho pendente */}
      {rascunho && (
        <div className={styles.draftBar}>
          <Badge tone="warning">Rascunho</Badge>
          <span className={styles.draftBarText}>
            Solicitação não finalizada, salva às {new Date(rascunho.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <div className={styles.draftBarActions}>
            <Button variant="link" onClick={continuarRascunho}>
              Continuar →
            </Button>
            <button type="button" className={styles.draftBarDiscard} onClick={descartarRascunhoPendente}>
              Descartar
            </button>
          </div>
        </div>
      )}

      {/* Cabeçalho */}
      <div className={styles.header}>
        <div>
          <h1>Solicitações de Compra</h1>
          {!loading && (
            <p className={styles.subtitle}>
              {total} solicitações · {abertos} em aberto · {atendidos} atendidas
            </p>
          )}
        </div>
        <Button to="/nova">+ Nova Solicitação</Button>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon}><IconSearch /></span>
          <input
            className={styles.searchInput}
            placeholder="Buscar por produto, nº, solicitante..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
          />
          {busca && (
            <button className={styles.clearBtn} onClick={() => setBusca('')}>×</button>
          )}
        </div>
        <div className={styles.viewToggle}>
          <button
            className={`${styles.viewBtn} ${view === 'table' ? styles.viewBtnActive : ''}`}
            onClick={() => changeView('table')}
            title="Visualização em lista"
          >
            <IconList />
          </button>
          <button
            className={`${styles.viewBtn} ${view === 'grid' ? styles.viewBtnActive : ''}`}
            onClick={() => changeView('grid')}
            title="Visualização em cards"
          >
            <IconGrid />
          </button>
        </div>
      </div>

      {/* Filtros de status */}
      <div className={styles.filterRow}>
        {Object.entries(STATUS_LABEL).map(([key, label]) => {
          const active = filtroStatus.includes(key)
          const tone = STATUS_TONE[key] ?? 'neutral'
          return (
            <button
              key={key}
              type="button"
              className={`${styles.filterChip} ${active ? styles.filterChipActive : ''}`}
              style={active ? {
                background: `var(--tone-${tone}-bg)`,
                color: `var(--tone-${tone}-text)`,
                borderColor: `var(--tone-${tone}-border)`,
              } : undefined}
              onClick={() => toggleStatus(key)}
            >
              {label}
            </button>
          )
        })}
        {filtroStatus.length > 0 && (
          <button type="button" className={styles.filterClear} onClick={() => setFiltroStatus([])}>
            × limpar
          </button>
        )}
      </div>

      {/* Conteúdo */}
      {loading && <p className={styles.info}>Carregando...</p>}
      {erro    && <p className={styles.erro}>{erro}</p>}

      {!loading && !erro && filtradas.length === 0 && (
        <div className={styles.empty}>
          <p>{hasFilter ? 'Nenhum resultado para os filtros aplicados.' : 'Nenhuma solicitação encontrada.'}</p>
          {hasFilter
            ? <Button variant="link" className={styles.emptyLink} onClick={() => { setBusca(''); setFiltroStatus([]) }}>Limpar filtros</Button>
            : <Button variant="link" to="/nova" className={styles.emptyLink}>Criar primeira solicitação →</Button>
          }
        </div>
      )}

      {/* Tabela */}
      {!loading && !erro && filtradas.length > 0 && view === 'table' && (
        <div className={styles.tabelaWrap}>
          <table className={styles.tabela}>
            <colgroup>
              <col style={{ width: '6%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '5%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '9%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Fornecedor</th>
                <th>Produto</th>
                <th>Almoxarifado</th>
                <th>Solicitante</th>
                <th>Itens</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map(s => (
                <tr
                  key={s.id}
                  className={styles.clickableRow}
                  onClick={() => navigate(`/solicitacao/${s.id}`)}
                >
                  <td className={styles.num}>{s.requestNumber}</td>
                  <td className={styles.muted}>{s.supplier || '—'}</td>
                  <td>
                    <div className={styles.productCell}>
                      <span className={styles.productName}>{s.items?.[0]?.productName ?? '—'}</span>
                      {s.items?.length > 1 && (
                        <span className={styles.moreItems}>+{s.items.length - 1} {s.items.length - 1 === 1 ? 'item' : 'itens'}</span>
                      )}
                    </div>
                  </td>
                  <td className={styles.muted}>{s.almoxarifadoName}</td>
                  <td className={styles.muted}>{s.requesterName}</td>
                  <td className={styles.muted}>{s.items?.length ?? 0}</td>
                  <td>
                    <Badge tone={STATUS_TONE[s.status] ?? 'neutral'}>{STATUS_LABEL[s.status] ?? s.status}</Badge>
                  </td>
                  <td className={styles.muted}>{new Date(s.createdAt).toLocaleDateString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Grid de cards */}
      {!loading && !erro && filtradas.length > 0 && view === 'grid' && (
        <div className={styles.grid}>
          {filtradas.map(s => <SolicitacaoCard key={s.id} s={s} />)}
        </div>
      )}

    </div>
  )
}
