import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import styles from './SolicitacaoDetalhe.module.css'
import { hasPerm, PERMS } from '../utils/permissions'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import Button from '../components/Button'
import Badge from '../components/Badge'
import RecusarPedidoModal from '../components/RecusarPedidoModal'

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

function StatusBanner({ status }) {
  const tone  = STATUS_TONE[status] ?? 'neutral'
  const label = STATUS_LABEL[status] ?? status
  return (
    <div
      className={styles.statusBanner}
      style={{
        background: `var(--tone-${tone}-bg)`,
        color: `var(--tone-${tone}-text)`,
        borderColor: `var(--tone-${tone}-border)`,
      }}
    >
      <span className={styles.bannerDot} />
      <div>
        <span className={styles.bannerMeta}>Status atual do pedido</span>
        <span className={styles.bannerLabel}>{label}</span>
      </div>
    </div>
  )
}

const UNIDADES = ['UN','CX','KG','G','L','ML','M','CM','M2','M3','PC','PR','DZ','PCT','RL','GL','SC','TN']

function InfoRow({ label, value, mono }) {
  if (!value) return null
  return (
    <div className={styles.infoRow}>
      <dt className={styles.dt}>{label}</dt>
      <dd className={`${styles.dd} ${mono ? styles.mono : ''}`}>{value}</dd>
    </div>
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
      setJustErr('Justificativa obrigatória (mínimo 5 caracteres).')
      return
    }
    setSaving(true); setErro(null)
    try {
      await api.patch(`/api/purchase-requests/${s.id}/status`, {
        newStatus: status,
        justification,
      })
      onSaved()
    } catch (err) {
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao salvar.')
      setSaving(false)
    }
  }

  function handleOverlayClick() {
    if (!saving) onClose()
  }

  return (
    <div className={styles.statusModalOverlay} onClick={handleOverlayClick} role="presentation">
      <div className={styles.statusModal} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <h2 className={styles.statusModalTitle}>Mudar de fase</h2>
        <p className={styles.statusModalSub}>Selecione a próxima fase de <strong>{s.requestNumber}</strong>.</p>

        <div className={styles.statusChips}>
          {s.nextAllowedStatuses.map(st => {
            const tone = STATUS_TONE[st] ?? 'neutral'
            return (
              <label
                key={st}
                className={`${styles.statusChip} ${status === st ? styles.statusChipActive : ''}`}
                style={{
                  background: `var(--tone-${tone}-bg)`,
                  color: `var(--tone-${tone}-text)`,
                  borderColor: `var(--tone-${tone}-border)`,
                }}
              >
                <input type="radio" name="statusModal" value={st} checked={status === st} onChange={() => setStatus(st)} className={styles.srOnly} />
                {STATUS_LABEL[st] ?? st}
              </label>
            )
          })}
        </div>

        {status && (
          <div className={styles.quickStatusForm}>
            <textarea
              className={`${styles.editTextarea} ${justErr ? styles.textareaError : ''}`}
              value={justification}
              onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }}
              onBlur={() => { if (justification.trim().length > 0 && justification.trim().length < 5) setJustErr('Justificativa obrigatória (mínimo 5 caracteres).') }}
              rows={2}
              placeholder="Justificativa da mudança (mín. 5 caracteres)"
              autoFocus
            />
            {justErr && <p className={styles.editErro}>{justErr}</p>}
          </div>
        )}
        {erro && <p className={styles.editErro}>{erro}</p>}

        <div className={styles.editActions}>
          <Button variant="link" tone="neutral" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button variant="primary" onClick={handleSave} disabled={!status} loading={saving}>
            Confirmar
          </Button>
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

function ItensTable({ items, comCompra = false }) {
  if (!items?.length) return <p className={styles.semItens}>Nenhum item.</p>
  return (
    <div className={styles.itensWrap}>
      <table className={styles.itensTable}>
        <thead>
          <tr>
            <th className={styles.thIdx}>#</th>
            <th>Produto</th>
            <th className={styles.thCod}>Cód. Seven</th>
            <th className={styles.thCod}>Cód. Peon</th>
            <th className={styles.thQtyH}>Qtd.</th>
            {comCompra && <th className={styles.thForn}>Fornecedor</th>}
            {comCompra && <th className={styles.thPed}>Nº Pedido</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={item.id ?? i}>
              <td className={styles.tdIdx}>{i + 1}</td>
              <td>
                <span className={styles.itemName}>{item.productName}</span>
                {item.description && (
                  <span className={styles.itemNote}>
                    <IconNote /> {item.description}
                  </span>
                )}
              </td>
              <td className={styles.mono}>{item.oldSystemCode || <span className={styles.dash}>—</span>}</td>
              <td className={styles.mono}>{item.newSystemCode || <span className={styles.dash}>—</span>}</td>
              <td className={styles.tdQty}>{item.quantity} <span className={styles.unit}>{item.unitOfMeasure}</span></td>
              {comCompra && <td className={styles.muted}>{item.supplier || <span className={styles.dash}>—</span>}</td>}
              {comCompra && <td className={styles.mono}>{item.orderNumber || <span className={styles.dash}>—</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const ITEM_NOVO = { productName:'', description:'', quantity:'', unitOfMeasure:'UN', oldSystemCode:'', newSystemCode:'', supplier:'', orderNumber:'' }

function IconPencil() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
    </svg>
  )
}
function IconX() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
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
function IconArrowRight() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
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
function IconNote() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  )
}

function ItemEditRow({ item, isComprador, onSave, onCancel }) {
  const [f, setF] = useState(item)
  const valido = f.productName.trim() && parseFloat(f.quantity) > 0
  function set(field) { return e => setF(p => ({ ...p, [field]: e.target.value })) }

  return (
    <tr className={styles.itemEditRow}>
      <td />
      <td colSpan={isComprador ? 7 : 5}>
        <div className={styles.itemEditGrid}>
          <div className={`${styles.ef} ${styles.efSpan2}`}>
            <span className={styles.efl}>Produto *</span>
            <input className={styles.ei} value={f.productName} onChange={set('productName')} maxLength={255} autoFocus />
          </div>
          <div className={`${styles.ef} ${styles.efSpan2}`}>
            <span className={styles.efl}>Descrição</span>
            <input className={styles.ei} value={f.description} onChange={set('description')} />
          </div>
          <div className={styles.ef}>
            <span className={styles.efl}>Qtd. *</span>
            <input className={styles.ei} type="number" step="0.001" min="0.001" value={f.quantity} onChange={set('quantity')} />
          </div>
          <div className={styles.ef}>
            <span className={styles.efl}>Unidade</span>
            <select className={styles.es} value={f.unitOfMeasure} onChange={set('unitOfMeasure')}>
              {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          {isComprador && <>
            <div className={styles.ef}>
              <span className={styles.efl}>Cód. Seven</span>
              <input className={styles.ei} value={f.oldSystemCode} onChange={set('oldSystemCode')} />
            </div>
            <div className={styles.ef}>
              <span className={styles.efl}>Cód. Peon</span>
              <input className={styles.ei} value={f.newSystemCode} onChange={set('newSystemCode')} />
            </div>
            <div className={styles.ef}>
              <span className={styles.efl}>Fornecedor</span>
              <input className={styles.ei} value={f.supplier} onChange={set('supplier')} placeholder="Nome do fornecedor" />
            </div>
            <div className={styles.ef}>
              <span className={styles.efl}>Nº Pedido</span>
              <input className={styles.ei} value={f.orderNumber} onChange={set('orderNumber')} placeholder="Nº do pedido" />
            </div>
          </>}
        </div>
        <div className={styles.itemEditActions}>
          <Button variant="primary" size="sm" onClick={() => onSave(f)} disabled={!valido}>Salvar item</Button>
          <Button variant="link" tone="neutral" size="sm" onClick={onCancel}>Cancelar</Button>
        </div>
      </td>
    </tr>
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

  function updateQty(idx, qty) {
    const next = items.map((it, i) => i === idx ? { ...it, quantity: qty } : it)
    setItems(next)
    onChange(next)
  }

  const hasSupplierOrOrder = items.some(i => i.supplier || i.orderNumber)
  const showCompraCol = isComprador || hasSupplierOrOrder

  return (
    <div>
      <table className={styles.itensTable}>
        <thead>
          <tr>
            <th className={styles.thIdx}>#</th>
            <th>Produto</th>
            {isComprador && <th className={styles.thCod}>Cód. Seven</th>}
            {isComprador && <th className={styles.thCod}>Cód. Peon</th>}
            <th className={styles.thQtyH}>Qtd.</th>
            {showCompraCol && <th className={styles.thForn}>Fornecedor</th>}
            {showCompraCol && <th className={styles.thPed}>Nº Pedido</th>}
            <th className={styles.thAct}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            editIdx === i
              ? <ItemEditRow key={i} item={item} isComprador={isComprador} onSave={d => saveItem(i, d)} onCancel={() => setEditIdx(null)} />
              : (
                <tr key={i} className={styles.editableRow}>
                  <td className={styles.tdIdx}>{i + 1}</td>
                  <td>
                    <span className={styles.itemName}>{item.productName}</span>
                    {item.description && (
                      <span className={styles.itemNote}>
                        <IconNote /> {item.description}
                      </span>
                    )}
                  </td>
                  {isComprador && <td className={styles.mono}>{item.oldSystemCode || <span className={styles.dash}>—</span>}</td>}
                  {isComprador && <td className={styles.mono}>{item.newSystemCode || <span className={styles.dash}>—</span>}</td>}
                  <td className={styles.tdQty}>
                    <input
                      type="number"
                      className={styles.qtyInput}
                      value={item.quantity}
                      onChange={e => updateQty(i, e.target.value)}
                      min="0.001"
                      step="0.001"
                      disabled={editIdx !== null}
                    />
                    <span className={styles.unit}>{item.unitOfMeasure}</span>
                  </td>
                  {showCompraCol && <td className={styles.muted}>{item.supplier || <span className={styles.dash}>—</span>}</td>}
                  {showCompraCol && <td className={styles.mono}>{item.orderNumber || <span className={styles.dash}>—</span>}</td>}
                  <td className={styles.tdRowActions}>
                    <Button variant="link" size="sm" className={styles.rowBtn} onClick={() => setEditIdx(i)} disabled={editIdx !== null} title="Editar campos do item">
                      <IconPencil />
                    </Button>
                    <Button variant="link" tone="danger" size="sm" className={styles.rowBtn} onClick={() => removeItem(i)} disabled={editIdx !== null} title="Remover item">
                      <IconX />
                    </Button>
                  </td>
                </tr>
              )
          ))}

          {editIdx === 'new' && (
            <ItemEditRow item={ITEM_NOVO} isComprador={isComprador} onSave={d => saveItem('new', d)} onCancel={() => setEditIdx(null)} />
          )}
        </tbody>
      </table>
      {editIdx === null && (
        <Button variant="link" className={styles.addItemBtn} onClick={() => setEditIdx('new')}>
          + Adicionar item
        </Button>
      )}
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
      setJustErr('Justificativa obrigatória (mínimo 5 caracteres).')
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
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao salvar.')
    } finally { setSaving(false) }
  }

  return (
    <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
      <p className={styles.editInfo}>Edite os itens abaixo. Apenas solicitações com status <strong>Solicitado</strong> podem ser alteradas.</p>
      <div className={styles.editField}>
        <label className={styles.editLabel}>Fornecedor <span className={styles.req}>*</span></label>
        <input
          className={styles.editInput}
          type="text"
          value={fornecedor}
          maxLength={255}
          onChange={e => setFornecedor(e.target.value)}
          placeholder="Nome do fornecedor"
        />
      </div>
      <div className={styles.editField}>
        <label className={styles.editLabel}>Descrição do pedido</label>
        <textarea
          className={styles.editTextarea}
          value={descricao}
          onChange={e => setDescricao(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Observações gerais sobre este pedido (opcional)"
        />
      </div>
      <div className={styles.itensEditorWrap}>
        <ItensEditor initialItems={s.items ?? []} isComprador={false} onChange={items => { editItemsRef.current = items; setItemCount(items.length) }} />
      </div>
      <div className={styles.editField}>
        <label className={styles.editLabel}>Justificativa <span className={styles.req}>*</span></label>
        <textarea
          className={`${styles.editTextarea} ${justErr ? styles.textareaError : ''}`}
          value={justification}
          onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }}
          rows={2}
          placeholder="Descreva o motivo da alteração (mín. 5 caracteres)"
        />
        {justErr && <p className={styles.editErro}>{justErr}</p>}
      </div>
      {erro && <p className={styles.editErro}>{erro}</p>}
      <div className={styles.editActions}>
        <Button variant="link" tone="neutral" onClick={onCancel}>Cancelar</Button>
        <Button variant="primary" type="submit" disabled={itemCount === 0 || !fornecedor.trim()} loading={saving}>
          Salvar alterações
        </Button>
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
      setJustErr('Justificativa obrigatória (mínimo 5 caracteres).')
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
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao salvar.')
    } finally { setSaving(false) }
  }

  return (
    <form className={styles.editForm} onSubmit={handleSubmit} noValidate>
      <div className={styles.itensEditorWrap}>
        <ItensEditor initialItems={s.items ?? []} isComprador={true} onChange={items => { editItemsRef.current = items; setItemCount(items.length) }} />
      </div>
      <div className={styles.editField}>
        <label className={styles.editLabel}>Justificativa <span className={styles.req}>*</span></label>
        <textarea
          className={`${styles.editTextarea} ${justErr ? styles.textareaError : ''}`}
          value={justification}
          onChange={e => { setJustification(e.target.value); if (justErr) setJustErr(null) }}
          rows={2}
          placeholder="Descreva o motivo da atualização (mín. 5 caracteres)"
        />
        {justErr && <p className={styles.editErro}>{justErr}</p>}
      </div>
      {erro && <p className={styles.editErro}>{erro}</p>}
      <div className={styles.editActions}>
        <Button variant="link" tone="neutral" onClick={onCancel}>Cancelar</Button>
        <Button variant="primary" type="submit" disabled={itemCount === 0} loading={saving}>
          Salvar alterações
        </Button>
      </div>
    </form>
  )
}

// ── Impressão do pedido ──────────────────────────────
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
  const fmtDate = d => { try { return new Date(d).toLocaleString('pt-BR') } catch { return '' } }
  const fmtQty  = q => { const n = parseFloat(q); return isNaN(n) ? esc(q) : n.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:3}) }

  const now        = new Date().toLocaleString('pt-BR')
  const logoUrl    = window.location.origin + '/fluvimar_frase.png'
  const stLabel    = LABELS[s.status]  ?? s.status
  const stStyle    = COLORS[s.status]  ?? 'background:#f3f4f6;color:#374151'
  const hasCompra  = s.items?.some(i => i.supplier || i.orderNumber)
  const items      = s.items ?? []

  const rows = items.map((item, i) => `
    <tr>
      <td style="text-align:center;font-weight:600;color:#9ca3af;font-size:10px">${i + 1}</td>
      <td>
        <div style="font-weight:600;color:#111827">${esc(item.productName)}</div>
        ${item.description ? `<div style="font-size:9px;color:#6b7280;margin-top:2px">${esc(item.description)}</div>` : ''}
      </td>
      <td style="font-family:monospace;font-size:9.5px;color:#374151">${esc(item.oldSystemCode) || '<span style="color:#d1d5db">—</span>'}</td>
      <td style="font-family:monospace;font-size:9.5px;color:#374151">${esc(item.newSystemCode) || '<span style="color:#d1d5db">—</span>'}</td>
      <td style="text-align:right;font-weight:600">${fmtQty(item.quantity)}</td>
      <td style="text-align:center;color:#6b7280">${esc(item.unitOfMeasure)}</td>
      ${hasCompra ? `<td>${esc(item.supplier) || '<span style="color:#d1d5db">—</span>'}</td><td style="font-family:monospace;font-size:9.5px">${esc(item.orderNumber) || '<span style="color:#d1d5db">—</span>'}</td>` : ''}
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8">
<title>Solicitação de Compra — ${esc(s.requestNumber)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#1a1a2e;background:#fff;padding:26px 32px}
/* ── Cabeçalho ── */
.hdr{display:flex;align-items:flex-start;justify-content:space-between;padding-bottom:14px;border-bottom:3px solid #0032a0;margin-bottom:20px}
.logo{height:38px;width:auto}
.doc-info{text-align:right}
.doc-info h1{font-size:18px;font-weight:700;color:#0032a0;text-transform:uppercase;letter-spacing:.6px}
.doc-info .num{font-size:13px;font-weight:700;color:#111827;margin-top:4px}
.doc-info .emit{font-size:9px;color:#9ca3af;margin-top:3px;letter-spacing:.2px}
/* ── Seções ── */
.sec{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.9px;color:#fff;background:#0032a0;padding:5px 14px;border-radius:4px 4px 0 0}
/* ── Grid de infos ── */
.info-wrap{display:flex;border:1px solid #c8d0e4;border-top:none;margin-bottom:20px;border-radius:0 0 6px 6px;overflow:hidden}
.info-col{flex:1;padding:10px 14px}
.info-col+.info-col{border-left:1px solid #e2e6f0}
.info-row{display:flex;align-items:baseline;gap:8px;padding:4px 0;border-bottom:1px solid #f0f2f8}
.info-row:last-child{border-bottom:none}
.info-lbl{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:#6b7280;min-width:90px;flex-shrink:0}
.info-val{font-size:11px;font-weight:500;color:#111827}
.badge{display:inline-block;padding:2px 10px;border-radius:99px;font-size:9px;font-weight:700}
/* ── Tabela de itens ── */
table{width:100%;border-collapse:collapse;margin-bottom:20px;border-radius:0 0 6px 6px;overflow:hidden}
thead tr th{background:#0032a0;color:#fff;padding:7px 10px;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;text-align:left;border:1px solid #001f6e;white-space:nowrap}
td{padding:7px 10px;border:1px solid #e2e6f0;vertical-align:top;color:#374151;font-size:10.5px}
tbody tr:nth-child(even) td{background:#f8faff}
/* ── Assinaturas ── */
.sigs{display:flex;gap:40px;margin-top:44px;padding-top:20px;border-top:1px solid #e2e6f0}
.sig{flex:1;text-align:center}
.sig-space{height:38px}
.sig-line{border-top:1.5px solid #374151;margin-bottom:6px}
.sig-name{font-size:10.5px;font-weight:600;color:#111827;min-height:15px}
.sig-role{font-size:8px;color:#9ca3af;text-transform:uppercase;letter-spacing:.5px;margin-top:1px}
/* ── Rodapé ── */
.foot{display:flex;justify-content:space-between;margin-top:20px;padding-top:8px;border-top:1px solid #f0f2f8;font-size:8.5px;color:#c2c8d4}
/* ── Barra de preview ── */
.preview-bar{display:flex;align-items:center;justify-content:space-between;background:#f0f4ff;border-bottom:2px solid #0032a0;padding:10px 24px;position:sticky;top:0;z-index:10;gap:12px}
.preview-bar-title{font-size:12px;font-weight:700;color:#0032a0;text-transform:uppercase;letter-spacing:.5px}
.preview-bar-actions{display:flex;gap:10px}
.btn-print{background:#0032a0;color:#fff;border:none;border-radius:6px;padding:7px 20px;font-size:12px;font-weight:700;cursor:pointer;letter-spacing:.3px;font-family:Arial,Helvetica,sans-serif}
.btn-print:hover{background:#002080}
.btn-close{background:#fff;color:#374151;border:1.5px solid #c8d0e4;border-radius:6px;padding:7px 16px;font-size:12px;font-weight:600;cursor:pointer;font-family:Arial,Helvetica,sans-serif}
.btn-close:hover{background:#f3f4f6}
/* ── Impressão ── */
@media print{
  body{padding:0}
  .preview-bar{display:none}
  @page{margin:14mm 12mm 12mm 12mm;size:A4 portrait}
  thead{display:table-header-group}
  tr{page-break-inside:avoid}
  .no-break{page-break-inside:avoid}
}
</style></head><body>

<div class="preview-bar">
  <span class="preview-bar-title">Pré-visualização do Pedido</span>
  <div class="preview-bar-actions">
    <button class="btn-close" onclick="window.close()">✕ Fechar</button>
    <button class="btn-print" onclick="window.print()">🖨 Imprimir</button>
  </div>
</div>

<div style="padding:26px 32px">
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
    <div class="info-row"><span class="info-lbl">Fornecedor</span><span class="info-val">${esc(s.supplier) || '—'}</span></div>
    <div class="info-row"><span class="info-lbl">Almoxarifado</span><span class="info-val">${esc(s.almoxarifadoName)}${s.almoxarifadoCode ? ' (' + esc(s.almoxarifadoCode) + ')' : ''}</span></div>
    <div class="info-row"><span class="info-lbl">Solicitante</span><span class="info-val">${esc(s.requesterName) || '—'}</span></div>
    ${s.buyerName ? `<div class="info-row"><span class="info-lbl">Comprador</span><span class="info-val">${esc(s.buyerName)}</span></div>` : ''}
    ${s.description ? `<div class="info-row"><span class="info-lbl">Descrição</span><span class="info-val">${esc(s.description)}</span></div>` : ''}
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
</body></html>`

  const w = window.open('', '_blank', 'width=960,height=800,scrollbars=yes')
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

  function carregar() {
    setLoading(true)
    Promise.all([
      api.get(`/api/purchase-requests/${id}`),
      api.get(`/api/purchase-requests/${id}/auditoria`),
    ])
      .then(([sRes, auditRes]) => {
        setS(sRes.data)
        setAuditLogs(auditRes.data)
      })
      .catch(() => setErro('Solicitação não encontrada.'))
      .finally(() => setLoading(false))
  }

  async function handleRecusarConfirm(justification) {
    await api.patch(`/api/purchase-requests/${id}/recusar`, { justification })
    setRecusarModalOpen(false)
    carregar()
  }

  async function handleDeletar() {
    setDeletando(true)
    try {
      await api.delete(`/api/purchase-requests/${id}`)
      navigate('/', { state: { toast: `Pedido ${s.requestNumber} excluído.` } })
    } catch {
      setErro('Erro ao excluir a solicitação.')
      setDeletandoConf(false)
      setDeletando(false)
    }
  }

  useEffect(() => { carregar() }, [id])
  useEffect(() => {
    document.title = s ? `${s.requestNumber} | Fluvimar` : 'Fluvimar — Solicitação de Compras'
  }, [s?.requestNumber])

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

  if (loading) return <p className={styles.info}>Carregando...</p>
  if (erro)    return <p className={styles.erroMsg}>{erro}</p>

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
  const hasCompra   = s.items?.some(i => i.supplier || i.orderNumber)

  return (
    <div className={styles.page}>

      <div className={styles.pageHead}>
        <Button variant="link" tone="neutral" onClick={() => navigate('/')}>← Voltar</Button>
        <div className={styles.headMain}>
          <div className={styles.titleRow}>
            <div>
              <p className={styles.titleNum}>{s.requestNumber}</p>
              <h1 className={styles.titleProd}>{s.items?.[0]?.productName ?? s.requestNumber}</h1>
            </div>
            <Badge tone={STATUS_TONE[s.status] ?? 'neutral'}>{STATUS_LABEL[s.status] ?? s.status}</Badge>
          </div>
          <div className={styles.headMeta}>
            <span>{s.almoxarifadoName} <span className={styles.mono}>({s.almoxarifadoCode})</span></span>
            <span className={styles.sep}>·</span>
            <span>Solicitante: {s.requesterName}</span>
            {s.buyerName && <><span className={styles.sep}>·</span><span>Comprador: {s.buyerName}</span></>}
          </div>
        </div>
        <div className={styles.headActions}>
          <button
            className={styles.btnPrint}
            onClick={() => { if (!imprimirPedido(s)) setPrintErro('Permita pop-ups para visualizar a impressão.') }}
            title="Imprimir pedido"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8"/>
            </svg>
            Imprimir
          </button>

          {(canAlterarStatus && s.nextAllowedStatuses?.length > 0 || (canEdit && !editMode) || canDelete || canRecusar) && (
            <div className={styles.menuWrap} ref={menuRef}>
              <button className={styles.btnMenu} onClick={() => setMenuOpen(o => !o)} title="Mais ações" aria-haspopup="true" aria-expanded={menuOpen}>
                <IconDots />
              </button>
              {menuOpen && (
                <div className={styles.menuDropdown} role="menu">
                  {canAlterarStatus && s.nextAllowedStatuses?.length > 0 && (
                    <button type="button" className={styles.menuItem} role="menuitem" onClick={() => { setStatusModalOpen(true); setMenuOpen(false) }}>
                      <IconArrowRight /> Mudar de fase
                    </button>
                  )}
                  {canEdit && !editMode && (
                    <button type="button" className={styles.menuItem} role="menuitem" onClick={() => { setEditMode(true); setMenuOpen(false) }}>
                      <IconPencil /> Editar itens
                    </button>
                  )}
                  {canRecusar && (
                    <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" onClick={() => { setRecusarModalOpen(true); setMenuOpen(false) }}>
                      <IconX /> Recusar pedido
                    </button>
                  )}
                  {canDelete && (
                    <>
                      {(canAlterarStatus && s.nextAllowedStatuses?.length > 0 || (canEdit && !editMode) || canRecusar) && <div className={styles.menuDivider} />}
                      <button type="button" className={`${styles.menuItem} ${styles.menuItemDanger}`} role="menuitem" onClick={() => { setDeletandoConf(true); setMenuOpen(false) }}>
                        <IconTrash /> Excluir
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <StatusBanner status={s.status} />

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
        message={`O pedido ${s.requestNumber} será excluído permanentemente.`}
        confirmLabel="Excluir"
        danger
        loading={deletando}
        onConfirm={handleDeletar}
        onCancel={() => setDeletandoConf(false)}
      />

      <Toast message={printErro} tone="error" onClose={() => setPrintErro(null)} />

      {editMode && (
        <div className={styles.editPanel}>
          <div className={styles.editPanelHead}>
            <span className={styles.editPanelTitle}>
              {canEditComp ? 'Edição de Itens — Compras' : 'Edição de Itens'}
            </span>
          </div>
          {canEditComp
            ? <EditComprador s={s} onSave={() => { setEditMode(false); carregar() }} onCancel={() => setEditMode(false)} />
            : <EditSolicitante s={s} onSave={() => { setEditMode(false); carregar() }} onCancel={() => setEditMode(false)} />
          }
        </div>
      )}

      <div className={styles.metaGrid}>
        <div className={styles.metaCard}>
          <dl className={styles.dl}>
            <InfoRow label="Nº Solicitação"  value={s.requestNumber} />
            <InfoRow label="Fornecedor"      value={s.supplier} />
            <InfoRow label="Status"          value={STATUS_LABEL[s.status] ?? s.status} />
            <InfoRow label="Almoxarifado"    value={`${s.almoxarifadoName} (${s.almoxarifadoCode})`} />
            <InfoRow label="Solicitante"     value={s.requesterName} />
            <InfoRow label="Comprador"       value={s.buyerName} />
          </dl>
        </div>
        <div className={styles.metaCard}>
          <dl className={styles.dl}>
            <InfoRow label="Criado em"  value={new Date(s.createdAt).toLocaleString('pt-BR')} />
            <InfoRow label="Atualizado" value={new Date(s.updatedAt).toLocaleString('pt-BR')} />
          </dl>
        </div>
      </div>

      {s.description && (
        <div className={styles.descricaoBox}>
          <span className={styles.descricaoLabel}>Descrição do pedido</span>
          <p className={styles.descricaoText}>{s.description}</p>
        </div>
      )}

      <div className={styles.itensSection}>
        <h2 className={styles.itensTitulo}>
          Itens
          <Badge tone="neutral">{s.items?.length ?? 0}</Badge>
        </h2>
        <ItensTable items={s.items} comCompra={hasCompra} />
      </div>

      {auditLogs.length > 0 && (
        <div className={styles.itensSection}>
          <h2 className={styles.itensTitulo}>
            Histórico de Observações
            <Badge tone="neutral">{auditLogs.length}</Badge>
          </h2>
          <div className={styles.timeline}>
            {auditLogs.map(log => (
              <div className={styles.timelineItem} key={log.id}>
                <span className={styles.timelineDot} />
                <div>
                  <p className={styles.timelineText}><strong>{log.changedByName}</strong></p>
                  <p className={styles.timelineMeta}>{new Date(log.changedAt).toLocaleString('pt-BR')}</p>
                  {log.justification && <p className={styles.motivo}>Motivo: {log.justification}</p>}
                  {log.changes?.length > 0 && (
                    <ul className={styles.changesList}>
                      {log.changes.map((c, i) => (
                        <li key={i}>{c.field}: {c.oldValue ?? '—'} → {c.newValue ?? '—'}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
