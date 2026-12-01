import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import fetchAll from '../api/fetchAll'
import { lerRascunho, descartarRascunho } from '../utils/rascunhoSolicitacao'
import { STATUS_LABEL, EM_ABERTO, statusTone } from '../utils/status'
import Button from '../components/Button'
import MarcadorVisto, { PontoLegenda } from '../components/MarcadorVisto'
import Select from '../components/Select'
import StatusTag from '../components/StatusTag'
import styles from './SolicitacaoList.module.css'

const CONSULTA_ESTREITA = '(max-width: 1100px)'
function assinarTela(cb) {
  const mq = window.matchMedia(CONSULTA_ESTREITA)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const lerTela = () => window.matchMedia(CONSULTA_ESTREITA).matches

const formatarData = iso => new Date(iso).toLocaleDateString('pt-BR')
const contarItens  = n => `${n} ${n === 1 ? 'item' : 'itens'}`

const paraISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const deISO   = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const dataCurta = s => { const d = deISO(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) }

function periodoRapido(tipo) {
  const hoje = new Date()
  const inicio = new Date(hoje)
  if (tipo === '7d') inicio.setDate(hoje.getDate() - 6)
  if (tipo === '30d') inicio.setDate(hoje.getDate() - 29)
  if (tipo === 'mes') inicio.setDate(1)
  return { de: paraISO(inicio), ate: paraISO(hoje) }
}
const PERIODOS = [
  { id: 'hoje', label: 'Hoje' },
  { id: '7d',   label: 'Últimos 7 dias' },
  { id: '30d',  label: 'Últimos 30 dias' },
  { id: 'mes',  label: 'Este mês' },
]

const ordenar = conjunto => [...conjunto].sort((a, b) => a.localeCompare(b, 'pt-BR'))
const comTodos = (lista, rotulo) => [{ value: '', label: rotulo }, ...lista.map(v => ({ value: v, label: v }))]

function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}
function IconGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  )
}
function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}
function IconPlus() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  )
}
function IconFilter() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/>
    </svg>
  )
}
function IconX() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  )
}

function SolicitacaoCard({ s }) {
  const qtd = s.items?.length ?? 0
  return (
    <li>
      <Link to={`/solicitacao/${s.id}`} className={styles.card}>
        <MarcadorVisto naoAberta={!s.firstOpenedAt} />
        <span className={styles.cardTop}>
          <span className={styles.cardNum}>{s.requestNumber}</span>
          <time className={styles.cardDate} dateTime={s.createdAt}>{formatarData(s.createdAt)}</time>
        </span>
        <span className={styles.cardTitle}>{s.items?.[0]?.productName ?? 'Sem itens'}</span>
        <span className={styles.cardSub}>
          {qtd > 1 ? `e mais ${contarItens(qtd - 1)}` : contarItens(qtd)}
        </span>
        <span className={styles.cardFacts}>
          <span><span className={styles.factLabel}>Fornecedor</span> {s.supplier || 'Não informado'}</span>
          <span><span className={styles.factLabel}>Almoxarifado</span> {s.almoxarifadoName}</span>
        </span>
        <span className={styles.cardFoot}>
          <StatusTag status={s.status} />
          <span className={styles.cardRequester}>{s.requesterName}</span>
        </span>
      </Link>
    </li>
  )
}

export default function SolicitacaoList() {
  const location  = useLocation()
  const navigate  = useNavigate()
  const [params, setParams] = useSearchParams()
  const [solicitacoes, setSolicitacoes] = useState([])
  const [loading, setLoading]           = useState(true)
  const [erro, setErro]                 = useState(null)
  const [tentativa, setTentativa]       = useState(0)
  const [painelAberto, setPainelAberto] = useState(false)
  const [view, setView]   = useState(() => localStorage.getItem('fluvimar_view') || 'table')
  const [toast, setToast] = useState(location.state?.toast ?? null)
  const [rascunho, setRascunho] = useState(() => lerRascunho())
  const telaEstreita = useSyncExternalStore(assinarTela, lerTela)
  const viewEfetiva  = telaEstreita ? 'grid' : view

  const busca        = params.get('q') ?? ''
  const filtroStatus = params.get('status')?.split(',').filter(Boolean) ?? []
  const solicitante  = params.get('solicitante') ?? ''
  const almox        = params.get('almox') ?? ''
  const fornecedor   = params.get('fornecedor') ?? ''
  const de           = params.get('de') ?? ''
  const ate          = params.get('ate') ?? ''
  const marcador     = params.get('marcador') ?? ''

  function setFiltros(mudancas) {
    setParams(prev => {
      const p = new URLSearchParams(prev)
      Object.entries(mudancas).forEach(([k, v]) => {
        const valor = Array.isArray(v) ? v.join(',') : v
        if (valor) p.set(k, valor); else p.delete(k)
      })
      return p
    }, { replace: true })
  }

  function toggleStatus(st) {
    setFiltros({ status: filtroStatus.includes(st) ? filtroStatus.filter(s => s !== st) : [...filtroStatus, st] })
  }

  function aplicarPeriodo(tipo) { setFiltros(periodoRapido(tipo)) }

  function limparFiltros() {
    setParams({}, { replace: true })
  }

  function continuarRascunho() {
    navigate('/nova', { state: { restoreDraft: true } })
  }

  function descartarRascunhoPendente() {
    descartarRascunho()
    setRascunho(null)
  }

  function tentarNovamente() {
    setLoading(true)
    setErro(null)
    setTentativa(t => t + 1)
  }

  useEffect(() => { document.title = 'Solicitações | Fluvimar' }, [])

  useEffect(() => {
    if (!toast) return
    window.history.replaceState({}, '')
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    let ignorar = false
    fetchAll('/api/purchase-requests')
      .then(data => { if (!ignorar) setSolicitacoes(data) })
      .catch(() => { if (!ignorar) setErro('Não foi possível carregar as solicitações. Verifique sua conexão e tente novamente.') })
      .finally(() => { if (!ignorar) setLoading(false) })
    return () => { ignorar = true }
  }, [tentativa])

  function changeView(v) {
    setView(v)
    localStorage.setItem('fluvimar_view', v)
  }

  const statusParam = params.get('status') ?? ''

  const filtradas = useMemo(() => {
    const inicio = de ? deISO(de) : null
    const fimDia = ate ? deISO(ate) : null
    const fim = fimDia && !Number.isNaN(fimDia.getTime()) ? new Date(fimDia.getTime() + 86400000) : null
    const statusSet = statusParam ? new Set(statusParam.split(',')) : null
    const q = busca.toLowerCase()
    return solicitacoes.filter(s => {
      if (marcador === 'nao-aberta' && s.firstOpenedAt) return false
      if (statusSet && !statusSet.has(s.status)) return false
      if (solicitante && s.requesterName !== solicitante) return false
      if (almox && s.almoxarifadoName !== almox) return false
      if (fornecedor && s.supplier !== fornecedor) return false
      if (inicio || fim) {
        const criado = new Date(s.createdAt)
        if (inicio && criado < inicio) return false
        if (fim && criado >= fim) return false
      }
      if (!q) return true
      return (
        s.requestNumber?.toLowerCase().includes(q) ||
        s.supplier?.toLowerCase().includes(q) ||
        s.requesterName?.toLowerCase().includes(q) ||
        s.almoxarifadoName?.toLowerCase().includes(q) ||
        s.items?.some(i => i.productName?.toLowerCase().includes(q))
      )
    })
  }, [solicitacoes, marcador, statusParam, solicitante, almox, fornecedor, de, ate, busca])

  const resumo = useMemo(() => {
    const porStatus = {}
    const solicitantes = new Set()
    const almoxs = new Set()
    const fornecedores = new Set()
    let abertos = 0
    let naoAbertas = 0
    for (const s of solicitacoes) {
      porStatus[s.status] = (porStatus[s.status] ?? 0) + 1
      if (EM_ABERTO.includes(s.status)) abertos++
      if (!s.firstOpenedAt) naoAbertas++
      if (s.requesterName) solicitantes.add(s.requesterName)
      if (s.almoxarifadoName) almoxs.add(s.almoxarifadoName)
      if (s.supplier) fornecedores.add(s.supplier)
    }
    return {
      porStatus,
      abertos,
      naoAbertas,
      opcoesSolicitante: comTodos(ordenar(solicitantes), 'Todos'),
      opcoesAlmox:       comTodos(ordenar(almoxs), 'Todos'),
      opcoesFornecedor:  comTodos(ordenar(fornecedores), 'Todos'),
    }
  }, [solicitacoes])

  const { porStatus, abertos, opcoesSolicitante, opcoesAlmox, opcoesFornecedor } = resumo
  const qtdNaoAbertas = resumo.naoAbertas

  const ativos = [
    solicitante && { id: 'solicitante', label: `Solicitante: ${solicitante}`, limpar: { solicitante: '' } },
    almox       && { id: 'almox',       label: `Almoxarifado: ${almox}`,      limpar: { almox: '' } },
    fornecedor  && { id: 'fornecedor',  label: `Fornecedor: ${fornecedor}`,   limpar: { fornecedor: '' } },
    (de || ate) && {
      id: 'periodo',
      label: de && ate ? `De ${dataCurta(de)} a ${dataCurta(ate)}` : de ? `A partir de ${dataCurta(de)}` : `Até ${dataCurta(ate)}`,
      limpar: { de: '', ate: '' },
    },
  ].filter(Boolean)

  const periodoAtivo = PERIODOS.find(p => {
    const r = periodoRapido(p.id)
    return r.de === de && r.ate === ate
  })?.id

  const hasFilter = busca || filtroStatus.length > 0 || ativos.length > 0 || marcador
  const total     = solicitacoes.length
  const pronto    = !loading && !erro

  return (
    <div className={styles.container}>

      {toast && <div className={styles.toast} role="status">{toast}</div>}

      {rascunho && (
        <div className={styles.draftBar}>
          <p className={styles.draftBarText}>
            <strong>Você tem uma solicitação não enviada.</strong>{' '}
            Rascunho salvo às {new Date(rascunho.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.
          </p>
          <div className={styles.draftBarActions}>
            <Button size="sm" onClick={continuarRascunho}>Continuar rascunho</Button>
            <button type="button" className={styles.draftBarDiscard} onClick={descartarRascunhoPendente}>
              Descartar
            </button>
          </div>
        </div>
      )}

      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Solicitações de compra</h1>
          <p className={styles.subtitle} aria-live="polite">
            {pronto
              ? total === 0
                ? 'Nenhum pedido registrado ainda.'
                : <><strong>{abertos}</strong> em aberto, de {total} {total === 1 ? 'solicitação' : 'solicitações'}</>
              : ' '}
          </p>
          {pronto && (qtdNaoAbertas > 0 || marcador) && (
            <button
              type="button"
              aria-pressed={marcador === 'nao-aberta'}
              className={`${styles.legendaBtn} ${marcador === 'nao-aberta' ? styles.legendaOn : ''}`}
              onClick={() => setFiltros({ marcador: marcador === 'nao-aberta' ? '' : 'nao-aberta' })}
            >
              <PontoLegenda />
              {qtdNaoAbertas} {qtdNaoAbertas === 1 ? 'ainda não aberta' : 'ainda não abertas'}
            </button>
          )}
        </div>
        <Button to="/nova" className={styles.newBtn}><IconPlus /> Nova solicitação</Button>
      </header>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <label htmlFor="busca-solicitacoes" className="sr-only">Buscar solicitações</label>
          <span className={styles.searchIcon}><IconSearch /></span>
          <input
            id="busca-solicitacoes"
            type="search"
            className={styles.searchInput}
            placeholder="Buscar por produto, número, fornecedor ou solicitante"
            value={busca}
            onChange={e => setFiltros({ q: e.target.value })}
            autoComplete="off"
          />
          {busca && (
            <button type="button" className={styles.clearBtn} onClick={() => setFiltros({ q: '' })} aria-label="Limpar busca">×</button>
          )}
        </div>

        <button
          type="button"
          className={`${styles.filterBtn} ${painelAberto || ativos.length > 0 ? styles.filterBtnOn : ''}`}
          aria-expanded={painelAberto}
          aria-controls="painel-filtros"
          onClick={() => setPainelAberto(a => !a)}
        >
          <IconFilter />
          <span className={styles.filterBtnText}>Filtros</span>
          {ativos.length > 0 && <span className={styles.filterBtnCount}>{ativos.length}</span>}
        </button>

        {!telaEstreita && (
          <div className={styles.viewToggle} role="group" aria-label="Modo de visualização">
            <button
              type="button"
              className={`${styles.viewBtn} ${view === 'table' ? styles.viewBtnActive : ''}`}
              onClick={() => changeView('table')}
              aria-pressed={view === 'table'}
              title="Ver em tabela"
            >
              <IconList /><span className={styles.viewBtnText}>Tabela</span>
            </button>
            <button
              type="button"
              className={`${styles.viewBtn} ${view === 'grid' ? styles.viewBtnActive : ''}`}
              onClick={() => changeView('grid')}
              aria-pressed={view === 'grid'}
              title="Ver em cartões"
            >
              <IconGrid /><span className={styles.viewBtnText}>Cartões</span>
            </button>
          </div>
        )}
      </div>

      {painelAberto && (
        <section id="painel-filtros" className={styles.panel} aria-label="Filtros">
          <div className={styles.panelGrid}>
            <div className={styles.panelField}>
              <span id="f-solic" className={styles.panelLabel}>Solicitante</span>
              <Select value={solicitante} onChange={v => setFiltros({ solicitante: v })} options={opcoesSolicitante} ariaLabelledby="f-solic" />
            </div>
            <div className={styles.panelField}>
              <span id="f-almox" className={styles.panelLabel}>Almoxarifado</span>
              <Select value={almox} onChange={v => setFiltros({ almox: v })} options={opcoesAlmox} ariaLabelledby="f-almox" />
            </div>
            <div className={styles.panelField}>
              <span id="f-forn" className={styles.panelLabel}>Fornecedor</span>
              <Select value={fornecedor} onChange={v => setFiltros({ fornecedor: v })} options={opcoesFornecedor} ariaLabelledby="f-forn" />
            </div>
          </div>

          <fieldset className={styles.periodo}>
            <legend className={styles.panelLabel}>Período de criação</legend>
            <div className={styles.periodoRow}>
              <div className={styles.presets}>
                {PERIODOS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={periodoAtivo === p.id}
                    className={`${styles.preset} ${periodoAtivo === p.id ? styles.presetOn : ''}`}
                    onClick={() => (periodoAtivo === p.id ? setFiltros({ de: '', ate: '' }) : aplicarPeriodo(p.id))}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className={styles.datas}>
                <label className={styles.dataField}>
                  <span>De</span>
                  <input type="date" className={styles.dateInput} value={de} max={ate || undefined} onChange={e => setFiltros({ de: e.target.value })} />
                </label>
                <label className={styles.dataField}>
                  <span>Até</span>
                  <input type="date" className={styles.dateInput} value={ate} min={de || undefined} onChange={e => setFiltros({ ate: e.target.value })} />
                </label>
              </div>
            </div>
          </fieldset>

          <div className={styles.panelFoot}>
            <span className={styles.panelResult} aria-live="polite">
              {pronto && `${filtradas.length} ${filtradas.length === 1 ? 'solicitação encontrada' : 'solicitações encontradas'}`}
            </span>
            {hasFilter && <button type="button" className={styles.linkBtn} onClick={limparFiltros}>Limpar tudo</button>}
            <Button size="sm" variant="secondary" onClick={() => setPainelAberto(false)}>Fechar filtros</Button>
          </div>
        </section>
      )}

      {!painelAberto && ativos.length > 0 && (
        <ul className={styles.activeList} aria-label="Filtros aplicados">
          {ativos.map(a => (
            <li key={a.id}>
              <button type="button" className={styles.activeChip} onClick={() => setFiltros(a.limpar)}>
                {a.label}
                <IconX />
                <span className="sr-only">(remover filtro)</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.filterRow} role="group" aria-label="Filtrar por status">
        {Object.entries(STATUS_LABEL).map(([key, label]) => {
          const active = filtroStatus.includes(key)
          const qtd = porStatus[key] ?? 0
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              className={`${styles.filterChip} ${active ? styles.filterChipActive : ''}`}
              style={{ '--status-color': `var(--status-${statusTone(key)})` }}
              onClick={() => toggleStatus(key)}
            >
              <span className={styles.filterDot} aria-hidden="true" />
              {label}
              {pronto && <span className={styles.filterCount}>{qtd}</span>}
            </button>
          )
        })}
        {filtroStatus.length > 0 && (
          <button type="button" className={styles.filterClear} onClick={() => setFiltros({ status: '' })}>
            Limpar status
          </button>
        )}
      </div>

      {loading && (
        <div className={styles.loading} role="status" aria-busy="true">
          <span className={styles.loadingBar} aria-hidden="true" />
          Carregando solicitações…
        </div>
      )}

      {erro && (
        <div className={styles.errorBox} role="alert">
          <p>{erro}</p>
          <Button variant="secondary" size="sm" onClick={tentarNovamente}>Tentar novamente</Button>
        </div>
      )}

      {pronto && filtradas.length === 0 && (
        <div className={styles.empty}>
          {hasFilter ? (
            <>
              <p className={styles.emptyTitle}>Nenhuma solicitação com esses filtros.</p>
              <Button variant="secondary" size="sm" onClick={limparFiltros}>Limpar filtros</Button>
            </>
          ) : (
            <>
              <p className={styles.emptyTitle}>Nenhuma solicitação ainda.</p>
              <Button to="/nova" size="sm"><IconPlus /> Criar a primeira solicitação</Button>
            </>
          )}
        </div>
      )}

      {pronto && filtradas.length > 0 && viewEfetiva === 'table' && (
        <div className={styles.tabelaWrap}>
          <table className={styles.tabela}>
            <thead>
              <tr>
                <th scope="col" className={styles.colNum}>Número</th>
                <th scope="col">Produto</th>
                <th scope="col" className={styles.colForn}>Fornecedor</th>
                <th scope="col" className={styles.colAlmox}>Almoxarifado</th>
                <th scope="col" className={styles.colSolic}>Solicitante</th>
                <th scope="col" className={styles.colStatus}>Status</th>
                <th scope="col" className={`${styles.thRight} ${styles.colData}`}>Data</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map(s => {
                const qtd = s.items?.length ?? 0
                const naoAberta = !s.firstOpenedAt
                return (
                  <tr
                    key={s.id}
                    className={`${styles.clickableRow} ${naoAberta ? styles.rowNova : ''}`}
                    onClick={() => navigate(`/solicitacao/${s.id}`)}
                  >
                    <td className={styles.numCell}>
                      <MarcadorVisto naoAberta={naoAberta} posicao="borda" />
                      <Link
                        to={`/solicitacao/${s.id}`}
                        className={styles.numLink}
                        onClick={e => e.stopPropagation()}
                      >
                        {s.requestNumber}
                      </Link>
                    </td>
                    <td>
                      <span className={styles.productName} title={s.items?.[0]?.productName}>
                        {s.items?.[0]?.productName ?? 'Sem itens'}
                      </span>
                      {qtd > 1 && <span className={styles.moreItems}>e mais {contarItens(qtd - 1)}</span>}
                    </td>
                    <td className={styles.muted} title={s.supplier}>{s.supplier || 'Não informado'}</td>
                    <td className={`${styles.muted} ${styles.colAlmox}`} title={s.almoxarifadoName}>{s.almoxarifadoName}</td>
                    <td className={`${styles.muted} ${styles.colSolic}`} title={s.requesterName}>{s.requesterName}</td>
                    <td><StatusTag status={s.status} /></td>
                    <td className={styles.dateCell}>
                      <time dateTime={s.createdAt}>{formatarData(s.createdAt)}</time>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {pronto && filtradas.length > 0 && viewEfetiva === 'grid' && (
        <ul className={styles.grid}>
          {filtradas.map(s => <SolicitacaoCard key={s.id} s={s} />)}
        </ul>
      )}

      {pronto && hasFilter && filtradas.length > 0 && (
        <p className={styles.resultCount} aria-live="polite">
          Mostrando {filtradas.length} de {total}
        </p>
      )}
    </div>
  )
}
