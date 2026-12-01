import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import fetchAll from '../api/fetchAll'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { STATUS_LABEL, statusTone } from '../utils/status'
import Button from '../components/Button'
import MarcadorVisto, { PontoLegenda } from '../components/MarcadorVisto'
import styles from './Kanban.module.css'

const COLUNAS_COMPRAS = [
  'Solicitado', 'EmCotacao', 'AguardandoEntrega', 'EntregueParcia',
  'EntregueNaoConforme', 'EntregueOk', 'TotalmenteAtendido', 'Recusado',
].map(status => ({ status, label: STATUS_LABEL[status], tone: statusTone(status) }))

const COLUNAS_NFE = [
  { status: 'Pendente', label: 'Pendente', tone: 'warning' },
  { status: 'Lancado',  label: 'Lançado',  tone: 'success' },
  { status: 'Recusado', label: 'Recusado', tone: 'danger' },
]

const dataCurta = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
const contarItens = n => `${n} ${n === 1 ? 'item' : 'itens'}`

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function CardCompra({ s }) {
  const extras = (s.items?.length ?? 0) - 1
  return (
    <li>
      <Link to={`/solicitacao/${s.id}`} className={styles.card}>
        <MarcadorVisto naoAberta={!s.firstOpenedAt} />
        <span className={styles.cardTop}>
          <span className={styles.cardNum}>{s.requestNumber}</span>
          <time className={styles.cardDate} dateTime={s.createdAt}>{dataCurta(s.createdAt)}</time>
        </span>
        <span className={styles.cardTitle}>{s.items?.[0]?.productName ?? 'Sem itens'}</span>
        {extras > 0 && <span className={styles.cardSub}>e mais {contarItens(extras)}</span>}
        <span className={styles.cardFacts}>
          {s.supplier && <span className={styles.cardFact}>{s.supplier}</span>}
          <span className={styles.cardFact}>{s.almoxarifadoName}</span>
        </span>
        <span className={styles.cardFoot}>
          <span className={styles.avatar} aria-hidden="true">{s.requesterName?.charAt(0)}</span>
          <span className={styles.cardPessoa}>{s.requesterName}</span>
        </span>
      </Link>
    </li>
  )
}

function CardNfe({ n }) {
  return (
    <li>
      <Link to={`/nfe/${n.id}`} className={styles.card}>
        <span className={styles.cardTop}>
          <span className={styles.cardNum}>Nº {String(n.nfeRequestNumber).padStart(4, '0')}</span>
          <time className={styles.cardDate} dateTime={n.createdAt}>{dataCurta(n.createdAt)}</time>
        </span>
        <span className={styles.cardTitle}>{n.fornecedor}</span>
        <span className={styles.cardSub}>
          {n.tipoLancamento === 'Nfe' ? `NF-e ${n.nfeNumero ?? ''}` : 'Outro tipo de lançamento'}
        </span>
        <span className={styles.cardFacts}>
          <span className={styles.cardFact}>
            {n.purchaseRequestNumber ? `Solicitação ${n.purchaseRequestNumber}` : 'Sem solicitação vinculada'}
          </span>
        </span>
        <span className={styles.cardFoot}>
          <span className={styles.avatar} aria-hidden="true">{n.requestedByName?.charAt(0)}</span>
          <span className={styles.cardPessoa}>{n.requestedByName}</span>
        </span>
      </Link>
    </li>
  )
}

function Coluna({ coluna, cards, renderCard }) {
  const tituloId = `col-${coluna.status}`
  return (
    <section className={styles.coluna} style={{ '--status-color': `var(--status-${coluna.tone})` }} aria-labelledby={tituloId}>
      <header className={styles.colunaHead}>
        <h2 id={tituloId} className={styles.colunaTitulo}>{coluna.label}</h2>
        <span className={styles.colunaQtd}>{cards.length}</span>
      </header>
      {cards.length === 0
        ? <p className={styles.vazio}>Nada nesta etapa</p>
        : <ul className={styles.colunaBody}>{cards.map(renderCard)}</ul>}
    </section>
  )
}

export default function Kanban() {
  const { user } = useAuth()

  const podeVerCompras = hasPerm(user, PERMS.ALTERAR_STATUS) || hasPerm(user, PERMS.EDITAR_COMPRAS)
  const podeVerNfe = hasPerm(user, PERMS.CRIAR_NFE) || hasPerm(user, PERMS.LANCAR_NFE) || hasPerm(user, PERMS.VISUALIZAR_NFE_FINANCEIRO)

  const [board,        setBoard]        = useState(podeVerCompras ? 'compras' : 'nfe')
  const [solicitacoes, setSolicitacoes] = useState([])
  const [nfeItens,     setNfeItens]     = useState([])
  const [loading,      setLoading]      = useState(true)
  const [erro,         setErro]         = useState(null)
  const [busca,        setBusca]        = useState('')
  const [tentativa,    setTentativa]    = useState(0)

  useEffect(() => { document.title = 'Kanban | Fluvimar' }, [])

  useEffect(() => {
    if (!podeVerCompras && !podeVerNfe) return
    let ignorar = false
    const req = board === 'compras'
      ? fetchAll('/api/purchase-requests').then(d => { if (!ignorar) setSolicitacoes(d) })
      : fetchAll('/api/nfe-requests').then(d => { if (!ignorar) setNfeItens(d) })
    req
      .catch(() => { if (!ignorar) setErro('Não foi possível carregar o quadro. Verifique sua conexão e tente novamente.') })
      .finally(() => { if (!ignorar) setLoading(false) })
    return () => { ignorar = true }
  }, [board, tentativa, podeVerCompras, podeVerNfe])

  if (!podeVerCompras && !podeVerNfe) return <Navigate to="/" replace />

  function trocarQuadro(b) {
    if (b === board) return
    setLoading(true)
    setErro(null)
    setBoard(b)
  }

  function tentarNovamente() {
    setLoading(true)
    setErro(null)
    setTentativa(t => t + 1)
  }

  const q = busca.toLowerCase()
  const filtradas = solicitacoes.filter(s => !q || (
    s.requestNumber?.toLowerCase().includes(q) ||
    s.requesterName?.toLowerCase().includes(q) ||
    s.supplier?.toLowerCase().includes(q) ||
    s.almoxarifadoName?.toLowerCase().includes(q) ||
    s.items?.some(i => i.productName?.toLowerCase().includes(q))
  ))
  const nfeFiltrados = nfeItens.filter(n => !q || (
    String(n.nfeRequestNumber).includes(q) ||
    n.fornecedor?.toLowerCase().includes(q) ||
    n.nfeNumero?.toLowerCase().includes(q) ||
    n.requestedByName?.toLowerCase().includes(q) ||
    n.purchaseRequestNumber?.toLowerCase().includes(q)
  ))

  const ehCompras = board === 'compras'
  const total     = ehCompras ? solicitacoes.length : nfeItens.length
  const achados   = ehCompras ? filtradas.length : nfeFiltrados.length
  const colunas   = ehCompras ? COLUNAS_COMPRAS : COLUNAS_NFE
  const qtdNaoAbertas = ehCompras ? solicitacoes.filter(x => !x.firstOpenedAt).length : 0

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Kanban</h1>
          <p className={styles.subtitle} aria-live="polite">
            {loading || erro
              ? ' '
              : busca
                ? `${achados} de ${total} ${ehCompras ? 'solicitações' : 'lançamentos'}`
                : `${total} ${ehCompras ? (total === 1 ? 'solicitação' : 'solicitações') : (total === 1 ? 'lançamento de NF-e' : 'lançamentos de NF-e')}`}
          </p>
          {!loading && !erro && qtdNaoAbertas > 0 && (
            <p className={styles.legenda}>
              <span><PontoLegenda />{qtdNaoAbertas} {qtdNaoAbertas === 1 ? 'ainda não aberta' : 'ainda não abertas'}</span>
            </p>
          )}
        </div>

        <div className={styles.headerRight}>
          {podeVerCompras && podeVerNfe && (
            <div className={styles.switch} role="group" aria-label="Quadro">
              <button type="button" aria-pressed={ehCompras} className={`${styles.switchBtn} ${ehCompras ? styles.switchOn : ''}`} onClick={() => trocarQuadro('compras')}>
                Compras
              </button>
              <button type="button" aria-pressed={!ehCompras} className={`${styles.switchBtn} ${!ehCompras ? styles.switchOn : ''}`} onClick={() => trocarQuadro('nfe')}>
                Lançamento de NF-e
              </button>
            </div>
          )}
          <div className={styles.searchWrap}>
            <label htmlFor="busca-kanban" className="sr-only">Buscar no quadro</label>
            <span className={styles.searchIcon}><IconSearch /></span>
            <input
              id="busca-kanban"
              type="search"
              className={styles.searchInput}
              placeholder={ehCompras ? 'Buscar produto, número, pessoa…' : 'Buscar fornecedor, NF-e, pessoa…'}
              value={busca}
              autoComplete="off"
              onChange={e => setBusca(e.target.value)}
            />
            {busca && <button type="button" className={styles.clearBtn} onClick={() => setBusca('')} aria-label="Limpar busca">×</button>}
          </div>
        </div>
      </header>

      {loading && (
        <div className={styles.estado} role="status" aria-busy="true">
          <span className={styles.loadingBar} aria-hidden="true" />
          Carregando quadro…
        </div>
      )}

      {erro && (
        <div className={`${styles.estado} ${styles.estadoErro}`} role="alert">
          <p>{erro}</p>
          <Button variant="secondary" size="sm" onClick={tentarNovamente}>Tentar novamente</Button>
        </div>
      )}

      {!loading && !erro && (
        <div className={styles.boardWrap}>
          <div className={styles.board}>
            {colunas.map(col => (
              <Coluna
                key={col.status}
                coluna={col}
                cards={(ehCompras ? filtradas : nfeFiltrados).filter(x => x.status === col.status)}
                renderCard={x => ehCompras
                  ? <CardCompra key={x.id} s={x} />
                  : <CardNfe key={x.id} n={x} />}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
