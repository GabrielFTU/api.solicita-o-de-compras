import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import styles from './SolicitacaoDetalhe.module.css'
import { hasPerm, PERMS } from '../utils/permissions'
import { ETAPAS, statusLabel, statusTone } from '../utils/status'
import { UNIDADES, formatarQtd } from '../utils/unidades'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import Button from '../components/Button'
import Select from '../components/Select'
import StatusTag from '../components/StatusTag'
import RecusarPedidoModal from '../components/RecusarPedidoModal'

const contarItens = n => `${n} ${n === 1 ? 'item' : 'itens'}`
const dataHora = iso => {
  const d = new Date(iso)
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

const ico = {
  width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}
function IconBack()   { return <svg {...ico}><polyline points="15 18 9 12 15 6"/></svg> }
function IconPencil() { return <svg {...ico}><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg> }
function IconX()      { return <svg {...ico}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> }
function IconTrash()  { return <svg {...ico}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg> }
function IconArrow()  { return <svg {...ico}><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg> }
function IconPrint()  { return <svg {...ico}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> }
function IconCheck()  { return <svg {...ico} width={12} height={12} strokeWidth={3.5}><polyline points="20 6 9 17 4 12"/></svg> }
function IconDots() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/>
    </svg>
  )
}

function TrilhaEtapas({ status, recusadoEm }) {
  const recusado = status === 'Recusado'
  const atual = recusado
    ? ETAPAS.findIndex(e => e.status.includes(recusadoEm))
    : ETAPAS.findIndex(e => e.status.includes(status))

  return (
    <ol className={styles.trilha} aria-label="Etapas do pedido">
      {ETAPAS.map((etapa, i) => {
        const feita = i < atual || (!recusado && i === atual && status === 'TotalmenteAtendido')
        const ehAtual = !recusado && i === atual && status !== 'TotalmenteAtendido'
        const label = etapa.id === 'recebido' && etapa.status.includes(status) ? statusLabel(status) : etapa.label
        const estado = feita ? 'feita' : ehAtual ? 'atual' : 'futura'
        return (
          <li
            key={etapa.id}
            className={`${styles.etapa} ${styles[`etapa_${estado}`]}`}
            style={ehAtual ? { '--etapa-cor': `var(--status-${statusTone(status)})` } : undefined}
            aria-current={ehAtual ? 'step' : undefined}
          >
            <span className={styles.etapaMarca} aria-hidden="true">{feita ? <IconCheck /> : i + 1}</span>
            <span className={styles.etapaLabel}>{label}</span>
            <span className="sr-only">{feita ? '(concluída)' : ehAtual ? '(etapa atual)' : ''}</span>
          </li>
        )
      })}
      {recusado && (
        <li className={`${styles.etapa} ${styles.etapa_recusada}`} aria-current="step">
          <span className={styles.etapaMarca} aria-hidden="true"><IconX /></span>
          <span className={styles.etapaLabel}>Recusado</span>
        </li>
      )}
    </ol>
  )
}

function StatusChangeModal({ s, onClose, onSaved }) {
  const [status, setStatus] = useState('')
  const [justification, setJustification] = useState('')
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState(null)
  const [justErr, setJustErr] = useState(null)

  async function handleSave() {
    if (justification.trim().length < 5) {
      setJustErr('Escreva pelo menos 5 caracteres.')
      return
    }
    setSaving(true); setErro(null)
    try {
      await api.patch(`/api/purchase-requests/${s.id}/status`, { newStatus: status, justification })
      onSaved()
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Não foi possível mudar a fase. Tente de novo.')
      setSaving(false)
    }
  }

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !saving) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [saving, onClose])

  return (
    <div className={styles.modalOverlay} onClick={() => { if (!saving) onClose() }} role="presentation">
      <div className={styles.modal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="titulo-fase">
        <h2 id="titulo-fase" className={styles.modalTitle}>Mudar de fase</h2>
        <p className={styles.modalSub}>Fase atual: <StatusTag status={s.status} /></p>

        <fieldset className={styles.faseOpcoes}>
          <legend className={styles.fieldLabel}>Próxima fase</legend>
          {s.nextAllowedStatuses.map(st => (
            <label key={st} className={`${styles.faseOpcao} ${status === st ? styles.faseOpcaoOn : ''}`}>
              <input type="radio" name="novaFase" value={st} checked={status === st} onChange={() => setStatus(st)} className={styles.radio} />
              <StatusTag status={st} />
            </label>
          ))}
        </fieldset>

        <label className={styles.fieldLabel} htmlFor="just-fase">Observação</label>
        <textarea
          id="just-fase"
          className={`${styles.textarea} ${justErr ? styles.inputError : ''}`}
          value={justification}
          onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }}
          rows={3}
          placeholder="O que aconteceu? Fica registrado no histórico."
          aria-invalid={!!justErr}
          aria-describedby={justErr ? 'err-fase' : undefined}
        />
        {justErr && <p id="err-fase" className={styles.fieldErr}>{justErr}</p>}
        {erro && <p className={styles.fieldErr} role="alert">{erro}</p>}

        <div className={styles.modalActions}>
          <Button variant="link" tone="neutral" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={!status} loading={saving}>Mudar fase</Button>
        </div>
      </div>
    </div>
  )
}

function itemToInput(item) {
  return {
    id:            item.id,
    productName:   item.productName   ?? '',
    description:   item.description   ?? '',
    quantity:      String(item.quantity),
    unitOfMeasure: item.unitOfMeasure  ?? 'UN',
    oldSystemCode: item.oldSystemCode  ?? '',
    newSystemCode: item.newSystemCode  ?? '',
    supplier:      item.supplier       ?? '',
    orderNumber:   item.orderNumber    ?? '',
  }
}

function ListaItens({ items }) {
  if (!items?.length) return <p className={styles.vazio}>Nenhum item.</p>
  return (
    <ol className={styles.itemList}>
      {items.map((item, i) => (
        <li key={item.id ?? i} className={styles.item}>
          <span className={styles.itemNum} aria-hidden="true">{i + 1}</span>
          <div className={styles.itemInfo}>
            <span className={styles.itemName}>{item.productName}</span>
            {item.description && <span className={styles.itemDesc}>{item.description}</span>}
            {(item.oldSystemCode || item.newSystemCode || item.supplier || item.orderNumber) && (
              <span className={styles.itemMeta}>
                {item.oldSystemCode && <span>Seven {item.oldSystemCode}</span>}
                {item.newSystemCode && <span>Peon {item.newSystemCode}</span>}
                {item.supplier && <span>Fornecedor {item.supplier}</span>}
                {item.orderNumber && <span>Pedido {item.orderNumber}</span>}
              </span>
            )}
          </div>
          <span className={styles.itemQty}>
            {formatarQtd(item.quantity)} <span className={styles.itemUnit}>{item.unitOfMeasure}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function resumoEvento(log) {
  const st = log.changes?.find(c => c.field === 'Status')
  if (st?.newValue === 'Recusado') return 'recusou o pedido'
  if (st) return 'mudou a fase'
  const n = log.changes?.length ?? 0
  if (n === 0) return 'deixou uma observação'
  return `editou o pedido (${n} ${n === 1 ? 'alteração' : 'alterações'})`
}

const PREFIXO_ITEM = /^\[([\s\S]*)\] (.+)$/

function valorCampo(campo, v) {
  if (v == null || v === '') return null
  if (campo === 'Status') return statusLabel(v)
  if (campo === 'Quantidade') return formatarQtd(String(v).replace(',', '.'))
  return v
}

function agruparPorItem(changes) {
  const grupos = []
  const porItem = new Map()
  for (const c of changes) {
    const m = PREFIXO_ITEM.exec(c.field)
    const item = m ? m[1] : ''
    const campo = m ? m[2] : c.field
    let grupo = porItem.get(item)
    if (!grupo) {
      grupo = { item, mudancas: [] }
      porItem.set(item, grupo)
      grupos.push(grupo)
    }
    grupo.mudancas.push({ ...c, campo })
  }
  for (const g of grupos) {
    const novoNome = g.mudancas.find(c => c.campo === 'Nome do Produto')?.newValue
    g.titulo = novoNome || g.item
  }
  return grupos
}

function Valor({ v, tipo }) {
  if (!v) return <span className={styles.mudVazio}>vazio</span>
  const Tag = tipo === 'antes' ? 'del' : 'ins'
  return <Tag className={tipo === 'antes' ? styles.mudVelho : styles.mudNovo} title={v.length > 80 ? v : undefined}>{v}</Tag>
}

function Alteracao({ c }) {
  const antes = valorCampo(c.campo, c.oldValue)
  const depois = valorCampo(c.campo, c.newValue)
  if (c.campo === 'Item adicionado') {
    return <div><dt>Item adicionado</dt><dd><Valor v={depois} tipo="depois" /></dd></div>
  }
  if (c.campo === 'Item removido') {
    return <div><dt>Item removido</dt><dd><Valor v={antes} tipo="antes" /></dd></div>
  }
  return (
    <div>
      <dt>{c.campo}</dt>
      <dd>
        <Valor v={antes} tipo="antes" />
        <span className={styles.mudSeta} aria-label="para"><IconArrow /></span>
        <Valor v={depois} tipo="depois" />
      </dd>
    </div>
  )
}

function Mudancas({ changes }) {
  return (
    <div className={styles.mudancas}>
      {agruparPorItem(changes).map(g => (
        <div key={g.item || '_pedido'} className={g.item ? styles.mudGrupoItem : styles.mudGrupo}>
          {g.item && <p className={styles.mudItem} title={g.titulo}>{g.titulo}</p>}
          <dl className={styles.mudLista}>
            {g.mudancas.map((c, i) => <Alteracao key={i} c={c} />)}
          </dl>
        </div>
      ))}
    </div>
  )
}

function Historico({ logs, s }) {
  return (
    <ol className={styles.timeline}>
      {logs.map(log => {
        const st = log.changes?.find(c => c.field === 'Status')
        const outras = log.changes?.filter(c => c.field !== 'Status') ?? []
        return (
          <li key={log.id} className={styles.evento}>
            <span className={styles.avatar} aria-hidden="true">{(log.changedByName || '?').charAt(0)}</span>
            <div className={styles.eventoCorpo}>
              <p className={styles.eventoTopo}>
                <strong>{log.changedByName}</strong> {resumoEvento(log)}
                <time className={styles.eventoHora} dateTime={log.changedAt}>{dataHora(log.changedAt)}</time>
              </p>

              {st && (
                <p className={styles.eventoFase}>
                  {st.oldValue && <StatusTag status={st.oldValue} />}
                  <span className={styles.mudSeta} aria-label="para"><IconArrow /></span>
                  <StatusTag status={st.newValue} />
                </p>
              )}

              {log.justification && <p className={styles.observacao}>{log.justification}</p>}

              {outras.length > 0 && <Mudancas changes={outras} />}
            </div>
          </li>
        )
      })}
      <li className={`${styles.evento} ${styles.eventoInicio}`}>
        <span className={styles.avatar} aria-hidden="true">{(s.requesterName || '?').charAt(0)}</span>
        <div className={styles.eventoCorpo}>
          <p className={styles.eventoTopo}>
            <strong>{s.requesterName}</strong> criou a solicitação
            <time className={styles.eventoHora} dateTime={s.createdAt}>{dataHora(s.createdAt)}</time>
          </p>
        </div>
      </li>
    </ol>
  )
}

const ITEM_NOVO = { productName:'', description:'', quantity:'', unitOfMeasure:'UN', oldSystemCode:'', newSystemCode:'', supplier:'', orderNumber:'' }

function ItemEditForm({ item, isComprador, onSave, onCancel }) {
  const [f, setF] = useState(item)
  const valido = f.productName.trim() && parseFloat(f.quantity) > 0
  function set(field) { return e => setF(p => ({ ...p, [field]: e.target.value })) }

  return (
    <div className={styles.itemEdit}>
      <div className={styles.editGrid}>
        <label className={`${styles.ef} ${styles.efWide}`}>
          <span className={styles.fieldLabel}>Produto <span className={styles.req} aria-hidden="true">*</span></span>
          <input className={styles.input} value={f.productName} onChange={set('productName')} maxLength={255} autoFocus />
        </label>
        <div className={styles.ef}>
          <span id="ed-qtd" className={styles.fieldLabel}>Quantidade <span className={styles.req} aria-hidden="true">*</span></span>
          <div className={styles.qtyGroup}>
            <input className={styles.qtyInput} type="number" inputMode="decimal" step="0.001" min="0.001" value={f.quantity} onChange={set('quantity')} aria-labelledby="ed-qtd" />
            <Select
              value={f.unitOfMeasure}
              onChange={v => setF(p => ({ ...p, unitOfMeasure: v }))}
              options={UNIDADES}
              ariaLabel="Unidade de medida"
              align="end"
              className={styles.unitSelect}
              triggerClassName={styles.unitTrigger}
            />
          </div>
        </div>
        <label className={`${styles.ef} ${styles.efFull}`}>
          <span className={styles.fieldLabel}>Especificação</span>
          <input className={styles.input} value={f.description} onChange={set('description')} />
        </label>
        {isComprador && <>
          <label className={styles.ef}>
            <span className={styles.fieldLabel}>Código Seven</span>
            <input className={styles.input} value={f.oldSystemCode} onChange={set('oldSystemCode')} />
          </label>
          <label className={styles.ef}>
            <span className={styles.fieldLabel}>Código Peon</span>
            <input className={styles.input} value={f.newSystemCode} onChange={set('newSystemCode')} />
          </label>
          <label className={styles.ef}>
            <span className={styles.fieldLabel}>Fornecedor do item</span>
            <input className={styles.input} value={f.supplier} onChange={set('supplier')} />
          </label>
          <label className={styles.ef}>
            <span className={styles.fieldLabel}>Nº do pedido</span>
            <input className={styles.input} value={f.orderNumber} onChange={set('orderNumber')} />
          </label>
        </>}
      </div>
      <div className={styles.itemEditActions}>
        <Button variant="link" tone="neutral" size="sm" onClick={onCancel}>Cancelar</Button>
        <Button size="sm" onClick={() => onSave(f)} disabled={!valido}>Salvar item</Button>
      </div>
    </div>
  )
}

function ItensEditor({ initialItems, isComprador, onChange }) {
  const [items, setItems] = useState(initialItems.map(itemToInput))
  const [editIdx, setEditIdx] = useState(null)

  function commit(newItems) {
    setItems(newItems)
    onChange(newItems)
  }

  function saveItem(idx, data) {
    const next = idx === 'new'
      ? [...items, { ...data, id: undefined }]
      : items.map((it, i) => i === idx ? { ...it, ...data } : it)
    commit(next)
    setEditIdx(null)
  }

  function removeItem(idx) {
    commit(items.filter((_, i) => i !== idx))
  }

  return (
    <div className={styles.editorWrap}>
      <ol className={styles.itemList}>
        {items.map((item, i) => (
          editIdx === i
            ? <li key={i} className={styles.itemEditing}><ItemEditForm item={item} isComprador={isComprador} onSave={d => saveItem(i, d)} onCancel={() => setEditIdx(null)} /></li>
            : (
              <li key={i} className={styles.item}>
                <span className={styles.itemNum} aria-hidden="true">{i + 1}</span>
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{item.productName}</span>
                  {item.description && <span className={styles.itemDesc}>{item.description}</span>}
                  {(item.oldSystemCode || item.newSystemCode || item.supplier || item.orderNumber) && (
                    <span className={styles.itemMeta}>
                      {item.oldSystemCode && <span>Seven {item.oldSystemCode}</span>}
                      {item.newSystemCode && <span>Peon {item.newSystemCode}</span>}
                      {item.supplier && <span>Fornecedor {item.supplier}</span>}
                      {item.orderNumber && <span>Pedido {item.orderNumber}</span>}
                    </span>
                  )}
                </div>
                <span className={styles.itemQty}>
                  {formatarQtd(item.quantity)} <span className={styles.itemUnit}>{item.unitOfMeasure}</span>
                </span>
                <span className={styles.itemActions}>
                  <button type="button" className={styles.rowBtn} onClick={() => setEditIdx(i)} disabled={editIdx !== null} title="Editar item">
                    <IconPencil /><span className="sr-only">Editar {item.productName}</span>
                  </button>
                  <button type="button" className={`${styles.rowBtn} ${styles.rowBtnDel}`} onClick={() => removeItem(i)} disabled={editIdx !== null} title="Remover item">
                    <IconTrash /><span className="sr-only">Remover {item.productName}</span>
                  </button>
                </span>
              </li>
            )
        ))}
        {editIdx === 'new' && (
          <li className={styles.itemEditing}>
            <ItemEditForm item={ITEM_NOVO} isComprador={isComprador} onSave={d => saveItem('new', d)} onCancel={() => setEditIdx(null)} />
          </li>
        )}
      </ol>
      {editIdx === null && (
        <Button variant="secondary" size="sm" className={styles.addItemBtn} onClick={() => setEditIdx('new')}>
          Adicionar item
        </Button>
      )}
    </div>
  )
}

function CampoJustificativa({ value, onChange, erro }) {
  return (
    <div className={styles.ef}>
      <label className={styles.fieldLabel} htmlFor="just-edicao">
        Motivo da alteração <span className={styles.req} aria-hidden="true">*</span>
      </label>
      <textarea
        id="just-edicao"
        className={`${styles.textarea} ${erro ? styles.inputError : ''}`}
        value={value}
        onChange={onChange}
        rows={2}
        placeholder="Fica registrado no histórico"
        aria-invalid={!!erro}
        aria-describedby={erro ? 'err-just' : undefined}
      />
      {erro && <p id="err-just" className={styles.fieldErr}>{erro}</p>}
    </div>
  )
}

function EditSolicitante({ s, onSave, onCancel }) {
  const [fornecedor,    setFornecedor]    = useState(s.supplier ?? '')
  const [descricao,     setDescricao]     = useState(s.description ?? '')
  const [justification, setJustification] = useState('')
  const [saving, setSaving] = useState(false)
  const [erro,   setErro]   = useState(null)
  const [justErr, setJustErr] = useState(null)
  const [itemCount, setItemCount] = useState((s.items ?? []).length)
  const editItemsRef = useRef(s.items ?? [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!fornecedor.trim()) return
    if (justification.trim().length < 5) {
      setJustErr('Escreva pelo menos 5 caracteres.')
      return
    }
    setSaving(true); setErro(null)
    try {
      await api.patch(`/api/purchase-requests/${s.id}/solicitante`, {
        supplier: fornecedor.trim(),
        description: descricao.trim() || null,
        items: editItemsRef.current.map(item => ({
          id:            item.id   || null,
          productName:   item.productName,
          description:   item.description   || null,
          quantity:      parseFloat(item.quantity),
          unitOfMeasure: item.unitOfMeasure,
          oldSystemCode: item.oldSystemCode || null,
          newSystemCode: item.newSystemCode || null,
          supplier:      null,
          orderNumber:   null,
        })),
        justification,
      })
      onSave()
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Não foi possível salvar. Tente de novo.')
    } finally { setSaving(false) }
  }

  return (
    <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
      <div className={styles.editRow}>
        <div className={styles.ef}>
          <label className={styles.fieldLabel} htmlFor="ed-forn">Fornecedor <span className={styles.req} aria-hidden="true">*</span></label>
          <input id="ed-forn" className={styles.input} type="text" value={fornecedor} maxLength={255} onChange={e => setFornecedor(e.target.value)} />
        </div>
        <div className={styles.ef}>
          <label className={styles.fieldLabel} htmlFor="ed-desc">Observações</label>
          <input id="ed-desc" className={styles.input} value={descricao} onChange={e => setDescricao(e.target.value)} maxLength={2000} />
        </div>
      </div>
      <ItensEditor initialItems={s.items ?? []} isComprador={false} onChange={items => { editItemsRef.current = items; setItemCount(items.length) }} />
      <CampoJustificativa value={justification} erro={justErr} onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }} />
      {erro && <p className={styles.fieldErr} role="alert">{erro}</p>}
      <div className={styles.editActions}>
        <Button variant="link" tone="neutral" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" disabled={itemCount === 0 || !fornecedor.trim()} loading={saving}>Salvar alterações</Button>
      </div>
    </form>
  )
}

function EditComprador({ s, onSave, onCancel }) {
  const [justification, setJustification] = useState('')
  const [saving, setSaving] = useState(false)
  const [erro,   setErro]   = useState(null)
  const [justErr, setJustErr] = useState(null)
  const [itemCount, setItemCount] = useState((s.items ?? []).length)
  const editItemsRef = useRef(s.items ?? [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (justification.trim().length < 5) {
      setJustErr('Escreva pelo menos 5 caracteres.')
      return
    }
    setSaving(true); setErro(null)
    try {
      await api.patch(`/api/purchase-requests/${s.id}/comprador`, {
        items: editItemsRef.current.map(item => ({
          id:            item.id   || null,
          productName:   item.productName,
          description:   item.description   || null,
          quantity:      parseFloat(item.quantity),
          unitOfMeasure: item.unitOfMeasure,
          oldSystemCode: item.oldSystemCode || null,
          newSystemCode: item.newSystemCode || null,
          supplier:      item.supplier      || null,
          orderNumber:   item.orderNumber   || null,
        })),
        status:        null,
        justification,
      })
      onSave()
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Não foi possível salvar. Tente de novo.')
    } finally { setSaving(false) }
  }

  return (
    <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
      <ItensEditor initialItems={s.items ?? []} isComprador={true} onChange={items => { editItemsRef.current = items; setItemCount(items.length) }} />
      <CampoJustificativa value={justification} erro={justErr} onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }} />
      {erro && <p className={styles.fieldErr} role="alert">{erro}</p>}
      <div className={styles.editActions}>
        <Button variant="link" tone="neutral" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" disabled={itemCount === 0} loading={saving}>Salvar alterações</Button>
      </div>
    </form>
  )
}

function imprimirPedido(s) {
  const LABELS = {
    Solicitado: 'Solicitado', EmCotacao: 'Em Cotação', AguardandoEntrega: 'Aguard. Entrega',
    EntregueOk: 'Entregue OK', EntregueParcia: 'Entregue Parcial',
    EntregueNaoConforme: 'Não Conforme', TotalmenteAtendido: 'Atendido', Recusado: 'Recusado',
  }
  const COLORS = {
    Solicitado:          'background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe',
    EmCotacao:           'background:#fef3c7;color:#78350f;border:1px solid #fcd34d',
    AguardandoEntrega:   'background:#ede9fe;color:#4c1d95;border:1px solid #c4b5fd',
    EntregueOk:          'background:#dcfce7;color:#14532d;border:1px solid #86efac',
    EntregueParcia:      'background:#ffedd5;color:#7c2d12;border:1px solid #fdba74',
    EntregueNaoConforme: 'background:#fee2e2;color:#7f1d1d;border:1px solid #fca5a5',
    TotalmenteAtendido:  'background:#dcfce7;color:#14532d;border:1px solid #86efac',
    Recusado:            'background:#fee2e2;color:#7f1d1d;border:1px solid #fca5a5',
  }

  const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  const fmtDate = d => { try { const x = new Date(d); return `${x.toLocaleDateString('pt-BR')} às ${x.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` } catch { return '' } }
  const fmtQty  = q => { const n = parseFloat(q); return isNaN(n) ? esc(q) : n.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:3}) }

  const now        = fmtDate(new Date())
  const logoUrl    = window.location.origin + '/fluvimar_frase.png'
  const stLabel    = LABELS[s.status]  ?? s.status
  const stStyle    = COLORS[s.status]  ?? 'background:#f3f4f6;color:#374151'
  const hasCompra  = s.items?.some(i => i.supplier || i.orderNumber)
  const items      = s.items ?? []

  const rows = items.map((item, i) => `
    <tr>
      <td style="text-align:center;font-weight:600;color:#4b5563;font-size:10px">${i + 1}</td>
      <td>
        <div style="font-weight:600;color:#111827">${esc(item.productName)}</div>
        ${item.description ? `<div style="font-size:9px;color:#6b7280;margin-top:2px">${esc(item.description)}</div>` : ''}
      </td>
      <td style="font-family:monospace;font-size:9.5px;color:#374151">${esc(item.oldSystemCode) || '<span style="color:#9ca3af">—</span>'}</td>
      <td style="font-family:monospace;font-size:9.5px;color:#374151">${esc(item.newSystemCode) || '<span style="color:#9ca3af">—</span>'}</td>
      <td style="text-align:right;font-weight:600">${fmtQty(item.quantity)}</td>
      <td style="text-align:center;color:#6b7280">${esc(item.unitOfMeasure)}</td>
      ${hasCompra ? `<td>${esc(item.supplier) || '<span style="color:#9ca3af">—</span>'}</td><td style="font-family:monospace;font-size:9.5px">${esc(item.orderNumber) || '<span style="color:#9ca3af">—</span>'}</td>` : ''}
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8">
<title>Solicitação de Compra — ${esc(s.requestNumber)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#1a1a2e;background:#e6eaf0}
.sheet{width:210mm;max-width:calc(100% - 32px);min-height:297mm;margin:24px auto 40px;padding:14mm 12mm 12mm;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12),0 10px 30px rgba(0,0,0,.10)}
.hdr{display:flex;flex-direction:column;align-items:center;gap:10px;padding-bottom:14px;border-bottom:3px solid #0032a0;margin-bottom:20px;text-align:center}
.logo{height:38px;width:auto}
.doc-info{text-align:center}
.doc-info h1{font-size:18px;font-weight:700;color:#0032a0;text-transform:uppercase;letter-spacing:.6px}
.doc-info .num{font-size:13px;font-weight:700;color:#111827;margin-top:4px}
.doc-info .emit{font-size:9px;color:#4b5563;margin-top:3px;letter-spacing:.2px}
.sec{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.9px;color:#fff;background:#0032a0;padding:5px 14px;border-radius:4px 4px 0 0}
.info-wrap{display:flex;border:1px solid #000;border-top:none;margin-bottom:20px;border-radius:0 0 6px 6px;overflow:hidden}
.info-col{flex:1;padding:10px 14px}
.info-col+.info-col{border-left:1px solid #b8c2d0}
.info-row{display:flex;align-items:baseline;gap:8px;padding:5px 0;border-bottom:1px solid #d3dae4}
.info-row:last-child{border-bottom:none}
.info-lbl{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#4b5563;min-width:90px;flex-shrink:0}
.info-val{font-size:11px;font-weight:500;color:#111827;white-space:nowrap}
.badge{display:inline-block;padding:2px 10px;border-radius:99px;font-size:9px;font-weight:700}
table{width:100%;border-collapse:collapse;margin-bottom:20px}
thead tr th{background:#0032a0;color:#fff;padding:7px 10px;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;text-align:left;border:1px solid #000;white-space:nowrap}
td{padding:7px 10px;border:1px solid #000;vertical-align:top;color:#374151;font-size:10.5px}
tbody tr:nth-child(even) td{background:#f8faff}
.sigs{display:flex;gap:40px;margin-top:44px;padding-top:20px}
.sig{flex:1;text-align:center}
.sig-space{height:38px}
.sig-line{border-top:1.5px solid #000;margin-bottom:6px}
.sig-name{font-size:10.5px;font-weight:600;color:#111827;min-height:15px}
.sig-role{font-size:8px;color:#4b5563;text-transform:uppercase;letter-spacing:.5px;margin-top:1px}
.foot{display:flex;justify-content:space-between;margin-top:20px;padding-top:8px;border-top:1px solid #d3dae4;font-size:8.5px;color:#6b7280}
.preview-bar{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 20px;background:#fff;border-bottom:1px solid #d6dee8;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.preview-bar-title{font-size:14px;font-weight:700;color:#13233a}
.preview-bar-title span{margin-left:8px;font-weight:400;color:#5b6b80}
.preview-bar-actions{display:flex;gap:8px}
.btn{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 16px;border-radius:6px;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:700;cursor:pointer}
.btn svg{width:15px;height:15px}
.btn-print{background:#0270e0;color:#fff;border:1px solid #0270e0}
.btn-print:hover{background:#015bb8;border-color:#015bb8}
.btn-close{background:#fff;color:#13233a;border:1px solid #c3cedb}
.btn-close:hover{background:#f3f6f9}
.btn:focus-visible{outline:2px solid #0270e0;outline-offset:2px}
@media print{
  body{background:#fff}
  .preview-bar{display:none}
  .sheet{width:auto;max-width:none;min-height:0;margin:0;padding:0;box-shadow:none}
  @page{margin:14mm 12mm 12mm 12mm;size:A4 portrait}
  thead{display:table-header-group}
  tr{page-break-inside:avoid}
  .no-break{page-break-inside:avoid}
}
</style></head><body>

<div class="preview-bar">
  <span class="preview-bar-title">Pré-visualização<span>Solicitação ${esc(s.requestNumber)}</span></span>
  <div class="preview-bar-actions">
    <button type="button" class="btn btn-close" onclick="window.close()">Fechar</button>
    <button type="button" class="btn btn-print" onclick="window.print()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
      Imprimir ou salvar PDF
    </button>
  </div>
</div>

<div class="sheet">
<div class="hdr">
  <img src="${logoUrl}" alt="Fluvimar" class="logo" onerror="this.style.display='none'">
  <div class="doc-info">
    <h1>Solicitação de Compra</h1>
    <div class="num">Nº ${esc(s.requestNumber)}</div>
    <div class="emit">Emitido em ${now}</div>
  </div>
</div>

<div class="sec">Informações do Pedido</div>
<div class="info-wrap">
  <div class="info-col">
    <div class="info-row"><span class="info-lbl">Nº Solicitação</span><span class="info-val">${esc(s.requestNumber)}</span></div>
    <div class="info-row"><span class="info-lbl">Fornecedor</span><span class="info-val" style="white-space:normal">${esc(s.supplier) || '—'}</span></div>
    <div class="info-row"><span class="info-lbl">Almoxarifado</span><span class="info-val" style="white-space:normal">${esc(s.almoxarifadoName)}${s.almoxarifadoCode ? ' (' + esc(s.almoxarifadoCode) + ')' : ''}</span></div>
    <div class="info-row"><span class="info-lbl">Solicitante</span><span class="info-val">${esc(s.requesterName) || '—'}</span></div>
    ${s.buyerName ? `<div class="info-row"><span class="info-lbl">Comprador</span><span class="info-val">${esc(s.buyerName)}</span></div>` : ''}
    ${s.description ? `<div class="info-row"><span class="info-lbl">Descrição</span><span class="info-val" style="white-space:normal">${esc(s.description)}</span></div>` : ''}
  </div>
  <div class="info-col">
    <div class="info-row"><span class="info-lbl">Status</span><span class="info-val"><span class="badge" style="${stStyle}">${esc(stLabel)}</span></span></div>
    <div class="info-row"><span class="info-lbl">Criado em</span><span class="info-val">${fmtDate(s.createdAt)}</span></div>
    <div class="info-row"><span class="info-lbl">Atualizado</span><span class="info-val">${fmtDate(s.updatedAt)}</span></div>
  </div>
</div>

<div class="sec">Itens do Pedido &mdash; ${items.length} ${items.length === 1 ? 'item' : 'itens'}</div>
<table>
  <colgroup>
    <col style="width:30px"><col><col style="width:82px"><col style="width:82px">
    <col style="width:64px"><col style="width:42px">
    ${hasCompra ? '<col><col style="width:90px">' : ''}
  </colgroup>
  <thead><tr>
    <th style="text-align:center">#</th>
    <th>Produto / Descrição</th>
    <th>Cód. Seven</th>
    <th>Cód. Peon</th>
    <th style="text-align:right">Quantidade</th>
    <th style="text-align:center">Un.</th>
    ${hasCompra ? '<th>Fornecedor</th><th>Nº Pedido</th>' : ''}
  </tr></thead>
  <tbody>${rows}</tbody>
</table>

<div class="no-break">
  <div class="sigs">
    <div class="sig">
      <div class="sig-space"></div>
      <div class="sig-line"></div>
      <div class="sig-name">${esc(s.requesterName)}</div>
      <div class="sig-role">Solicitante</div>
    </div>
    <div class="sig">
      <div class="sig-space"></div>
      <div class="sig-line"></div>
      <div class="sig-name">${s.buyerName ? esc(s.buyerName) : ''}</div>
      <div class="sig-role">Comprador</div>
    </div>
    <div class="sig">
      <div class="sig-space"></div>
      <div class="sig-line"></div>
      <div class="sig-name">&nbsp;</div>
      <div class="sig-role">Aprovação</div>
    </div>
  </div>
  <div class="foot">
    <span>Fluvimar &mdash; Solicitação de Compras</span>
    <span>${esc(s.requestNumber)} &mdash; ${now}</span>
  </div>
</div>

</div>
<script>document.addEventListener("keydown",function(e){if(e.key==="Escape")window.close()})</script>
</body></html>`

  const w = window.open('', '_blank', 'width=1000,height=900,scrollbars=yes')
  if (!w) return false
  w.document.write(html)
  w.document.close()
  w.focus()
  return true
}

export default function SolicitacaoDetalhe() {
  const { id }       = useParams()
  const navigate     = useNavigate()
  const { user }     = useAuth()
  const [s,        setS]        = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [erro,     setErro]     = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [deletandoConf, setDeletandoConf] = useState(false)
  const [deletando,     setDeletando]     = useState(false)
  const [menuOpen,        setMenuOpen]        = useState(false)
  const [statusModalOpen, setStatusModalOpen] = useState(false)
  const [recusarModalOpen, setRecusarModalOpen] = useState(false)
  const [printErro,       setPrintErro]       = useState(null)
  const menuRef = useRef(null)

  const [versao, setVersao] = useState(0)

  function carregar() {
    setLoading(true)
    setVersao(v => v + 1)
  }

  useEffect(() => {
    let ignorar = false
    Promise.all([
      api.get(`/api/purchase-requests/${id}`),
      api.get(`/api/purchase-requests/${id}/auditoria`),
    ])
      .then(([sRes, auditRes]) => {
        if (ignorar) return
        setS(sRes.data)
        setAuditLogs(auditRes.data)
      })
      .catch(() => { if (!ignorar) setErro('Não encontramos esta solicitação. Ela pode ter sido excluída ou você não tem acesso a ela.') })
      .finally(() => { if (!ignorar) setLoading(false) })
    return () => { ignorar = true }
  }, [id, versao])

  async function handleRecusarConfirm(justification) {
    await api.patch(`/api/purchase-requests/${id}/recusar`, { justification })
    setRecusarModalOpen(false)
    carregar()
  }

  async function handleDeletar() {
    setDeletando(true)
    try {
      await api.delete(`/api/purchase-requests/${id}`)
      navigate('/', { state: { toast: `Solicitação ${s.requestNumber} excluída.` } })
    } catch {
      setPrintErro('Não foi possível excluir a solicitação.')
      setDeletandoConf(false)
      setDeletando(false)
    }
  }

  const numeroPedido = s?.requestNumber
  useEffect(() => {
    document.title = numeroPedido ? `${numeroPedido} | Fluvimar` : 'Solicitação | Fluvimar'
  }, [numeroPedido])

  useEffect(() => {
    if (!menuOpen) return
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    function handleEscape(e) { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [menuOpen])

  if (loading && !s) {
    return (
      <div className={styles.estado} role="status" aria-busy="true">
        <span className={styles.loadingBar} aria-hidden="true" />
        Carregando solicitação…
      </div>
    )
  }
  if (erro) {
    return (
      <div className={styles.estado} role="alert">
        <p>{erro}</p>
        <Button variant="secondary" size="sm" to="/">Voltar para Solicitações</Button>
      </div>
    )
  }

  const canCriarSolic        = hasPerm(user, PERMS.CRIAR_SOLIC)
  const canAlterarStatus     = hasPerm(user, PERMS.ALTERAR_STATUS)
  const canEditarCompras     = hasPerm(user, PERMS.EDITAR_COMPRAS)
  const canEditarTerceiros   = hasPerm(user, PERMS.EDITAR_SOLIC_TERCEIROS)
  const isDono      = !!user && s.requesterId === user.id
  const canEditSol  = canCriarSolic && s.status === 'Solicitado' && (isDono || canEditarTerceiros)
  const canEditComp = (canAlterarStatus || canEditarCompras) && (s.status === 'Solicitado' || s.status === 'EmCotacao')
  const canEdit     = canEditSol || canEditComp
  const canDelete   = hasPerm(user, PERMS.EXCLUIR_SOLIC) && s.status === 'Solicitado' && isDono
  const canRecusar  = canAlterarStatus && s.status !== 'Recusado' && s.status !== 'TotalmenteAtendido'
  const canMudarFase = canAlterarStatus && s.nextAllowedStatuses?.length > 0

  const qtdItens  = s.items?.length ?? 0
  const recusadoEm = auditLogs
    .flatMap(l => l.changes ?? [])
    .find(c => c.field === 'Status' && c.newValue === 'Recusado')?.oldValue

  function imprimir() {
    if (!imprimirPedido(s)) setPrintErro('Permita pop-ups neste site para abrir a impressão.')
  }

  return (
    <div className={styles.page}>

      <header className={styles.head}>
        <Link to="/" className={styles.backLink}><IconBack /> Solicitações</Link>

        <div className={styles.headRow}>
          <div className={styles.headText}>
            <p className={styles.headNum}>
              <span className={styles.num}>{s.requestNumber}</span>
              <StatusTag status={s.status} size="lg" />
            </p>
            <h1 className={styles.title}>
              {s.items?.[0]?.productName ?? `Solicitação ${s.requestNumber}`}
              {qtdItens > 1 && <span className={styles.titleMais}> e mais {contarItens(qtdItens - 1)}</span>}
            </h1>
          </div>

          <div className={styles.headActions}>
            {canMudarFase && (
              <Button onClick={() => setStatusModalOpen(true)}>Mudar de fase</Button>
            )}
            {canEdit && !editMode && (
              <Button variant="secondary" onClick={() => setEditMode(true)}><IconPencil /> Editar</Button>
            )}
            <Button variant="secondary" onClick={imprimir} title="Imprimir pedido">
              <IconPrint /><span className={styles.hideSm}>Imprimir</span>
            </Button>

            {(canRecusar || canDelete) && (
              <div className={styles.menuWrap} ref={menuRef}>
                <button
                  type="button"
                  className={styles.btnMenu}
                  onClick={() => setMenuOpen(o => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  title="Mais ações"
                >
                  <IconDots /><span className="sr-only">Mais ações</span>
                </button>
                {menuOpen && (
                  <div className={styles.menuDropdown} role="menu">
                    {canRecusar && (
                      <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" onClick={() => { setRecusarModalOpen(true); setMenuOpen(false) }}>
                        <IconX /> Recusar pedido
                      </button>
                    )}
                    {canDelete && (
                      <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" onClick={() => { setDeletandoConf(true); setMenuOpen(false) }}>
                        <IconTrash /> Excluir solicitação
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <TrilhaEtapas status={s.status} recusadoEm={recusadoEm} />
      </header>

      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.card} aria-labelledby="sec-itens">
            <div className={styles.cardHead}>
              <h2 id="sec-itens" className={styles.cardTitle}>{editMode ? 'Editando itens' : 'Itens'}</h2>
              {!editMode && <span className={styles.cardCount}>{contarItens(qtdItens)}</span>}
            </div>
            {editMode
              ? canEditComp
                ? <EditComprador s={s} onSave={() => { setEditMode(false); carregar() }} onCancel={() => setEditMode(false)} />
                : <EditSolicitante s={s} onSave={() => { setEditMode(false); carregar() }} onCancel={() => setEditMode(false)} />
              : <ListaItens items={s.items} />}
          </section>

          <section className={styles.card} aria-labelledby="sec-historico">
            <div className={styles.cardHead}>
              <h2 id="sec-historico" className={styles.cardTitle}>Histórico</h2>
              <span className={styles.cardCount}>mais recente primeiro</span>
            </div>
            <Historico logs={auditLogs} s={s} />
          </section>
        </div>

        <aside className={styles.aside}>
          <section className={styles.card} aria-labelledby="sec-dados">
            <h2 id="sec-dados" className={`${styles.cardTitle} ${styles.cardTitlePad}`}>Dados do pedido</h2>
            <dl className={styles.dados}>
              <div><dt>Fornecedor</dt><dd>{s.supplier || 'Não informado'}</dd></div>
              <div><dt>Almoxarifado</dt><dd>{s.almoxarifadoName} <span className={styles.code}>{s.almoxarifadoCode}</span></dd></div>
              <div><dt>Solicitante</dt><dd>{s.requesterName}</dd></div>
              <div><dt>Comprador</dt><dd>{s.buyerName || <span className={styles.vazioInline}>Ainda não definido</span>}</dd></div>
              <div><dt>Criada em</dt><dd>{dataHora(s.createdAt)}</dd></div>
              <div>
                <dt>Aberta pela primeira vez</dt>
                <dd>
                  {s.firstOpenedAt
                    ? <>{s.firstOpenedByName || 'Alguém'}, em {dataHora(s.firstOpenedAt)}</>
                    : <span className={styles.vazioInline}>Ninguém abriu ainda</span>}
                </dd>
              </div>
              <div><dt>Última atualização</dt><dd>{dataHora(s.updatedAt)}</dd></div>
            </dl>
          </section>

          {s.description && (
            <section className={styles.card} aria-labelledby="sec-obs">
              <h2 id="sec-obs" className={`${styles.cardTitle} ${styles.cardTitlePad}`}>Observações do pedido</h2>
              <p className={styles.descricao}>{s.description}</p>
            </section>
          )}
        </aside>
      </div>

      {statusModalOpen && (
        <StatusChangeModal s={s} onClose={() => setStatusModalOpen(false)} onSaved={() => { setStatusModalOpen(false); carregar() }} />
      )}

      {recusarModalOpen && (
        <RecusarPedidoModal
          numero={s.requestNumber}
          onClose={() => setRecusarModalOpen(false)}
          onConfirm={handleRecusarConfirm}
        />
      )}

      <ConfirmModal
        open={deletandoConf}
        title="Excluir solicitação?"
        message={`A solicitação ${s.requestNumber} será excluída permanentemente. Isso não pode ser desfeito.`}
        confirmLabel="Excluir solicitação"
        danger
        loading={deletando}
        onConfirm={handleDeletar}
        onCancel={() => setDeletandoConf(false)}
      />

      <Toast message={printErro} tone="error" onClose={() => setPrintErro(null)} />
    </div>
  )
}
