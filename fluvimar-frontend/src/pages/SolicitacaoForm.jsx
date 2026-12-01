import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import ConfirmModal from '../components/ConfirmModal'
import Button from '../components/Button'
import Select from '../components/Select'
import { UNIDADES, formatarQtd } from '../utils/unidades'
import { lerRascunho, salvarRascunho, descartarRascunho } from '../utils/rascunhoSolicitacao'
import styles from './SolicitacaoForm.module.css'

const ITEM_VAZIO = { productName: '', description: '', oldSystemCode: '', newSystemCode: '', quantity: '', unitOfMeasure: 'UN' }

let seq = 0
const novoUid = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`
const comUid = lista => (lista ?? []).map(it => (it.uid ? it : { ...it, uid: novoUid() }))

const contarItens = n => `${n} ${n === 1 ? 'item' : 'itens'}`

function IconPlus() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  )
}
function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  )
}
function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  )
}
function IconBack() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  )
}
function IconCheck() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

function IconPin() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
    </svg>
  )
}

function ItemComposer({ value, onChange, onConfirm, onCancelEdit, editing }) {
  const prodRef = useRef(null)
  const [errors, setErrors] = useState({ productName: null, quantity: null })

  useEffect(() => { if (editing) prodRef.current?.focus() }, [editing])

  function validar() {
    const errs = {}
    if (!value.productName.trim()) errs.productName = 'Informe o nome do produto.'
    if (!(parseFloat(value.quantity) > 0)) errs.quantity = 'Use uma quantidade maior que zero.'
    return errs
  }

  function confirmar() {
    const errs = validar()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      if (errs.productName) prodRef.current?.focus()
      return
    }
    setErrors({ productName: null, quantity: null })
    onConfirm()
    prodRef.current?.focus()
  }

  function change(field, val) {
    onChange(field, val)
    if (errors[field]) setErrors(p => ({ ...p, [field]: null }))
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); confirmar() }
    if (e.key === 'Escape' && editing) onCancelEdit()
  }

  return (
    <div className={`${styles.composer} ${editing ? styles.composerEditing : ''}`} onKeyDown={onKeyDown}>
      {editing && <p className={styles.composerNote}>Editando o item {editing}</p>}

      <div className={styles.composerGrid}>
        <div className={`${styles.field} ${styles.cProduto}`}>
          <label htmlFor="item-produto" className={styles.label}>Produto <span className={styles.req} aria-hidden="true">*</span></label>
          <input
            ref={prodRef}
            id="item-produto"
            className={`${styles.input} ${errors.productName ? styles.inputError : ''}`}
            placeholder="Ex.: Óleo lubrificante 15W40"
            value={value.productName}
            maxLength={255}
            autoComplete="off"
            aria-invalid={!!errors.productName}
            aria-describedby={errors.productName ? 'err-produto' : undefined}
            onChange={e => change('productName', e.target.value)}
          />
          {errors.productName && <span id="err-produto" className={styles.fieldErr}>{errors.productName}</span>}
        </div>

        <div className={`${styles.field} ${styles.cQtd}`}>
          <span id="lbl-qtd" className={styles.label}>Quantidade <span className={styles.req} aria-hidden="true">*</span></span>
          <div className={`${styles.qtyGroup} ${errors.quantity ? styles.qtyGroupError : ''}`}>
            <input
              id="item-qtd"
              className={styles.qtyInput}
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0.001"
              placeholder="0"
              aria-labelledby="lbl-qtd"
              aria-invalid={!!errors.quantity}
              aria-describedby={errors.quantity ? 'err-qtd' : undefined}
              value={value.quantity}
              onChange={e => change('quantity', e.target.value)}
            />
            <Select
              value={value.unitOfMeasure}
              onChange={v => onChange('unitOfMeasure', v)}
              options={UNIDADES}
              ariaLabel="Unidade de medida"
              align="end"
              className={styles.unitSelect}
              triggerClassName={styles.unitTrigger}
            />
          </div>
          {errors.quantity && <span id="err-qtd" className={styles.fieldErr}>{errors.quantity}</span>}
        </div>

        <div className={`${styles.field} ${styles.cEspec}`}>
          <label htmlFor="item-espec" className={styles.label}>Especificação <span className={styles.optional}>opcional</span></label>
          <input
            id="item-espec"
            className={styles.input}
            placeholder="Marca, medida, modelo ou aplicação"
            value={value.description}
            autoComplete="off"
            onChange={e => onChange('description', e.target.value)}
          />
        </div>

        <div className={`${styles.field} ${styles.cSeven}`}>
          <label htmlFor="item-seven" className={styles.label}>Código Seven <span className={styles.optional}>opcional</span></label>
          <input
            id="item-seven"
            className={styles.input}
            value={value.oldSystemCode}
            autoComplete="off"
            onChange={e => onChange('oldSystemCode', e.target.value)}
          />
        </div>

        <div className={`${styles.field} ${styles.cPeon}`}>
          <label htmlFor="item-peon" className={styles.label}>Código Peon <span className={styles.optional}>opcional</span></label>
          <input
            id="item-peon"
            className={styles.input}
            value={value.newSystemCode}
            autoComplete="off"
            onChange={e => onChange('newSystemCode', e.target.value)}
          />
        </div>

        <div className={styles.cAcoes}>
          {editing && (
            <Button variant="link" tone="neutral" onClick={onCancelEdit}>Cancelar edição</Button>
          )}
          <Button variant={editing ? 'primary' : 'secondary'} onClick={confirmar} className={styles.addBtn}>
            {editing ? 'Salvar item' : <><IconPlus /> Adicionar à lista</>}
          </Button>
        </div>
      </div>
    </div>
  )
}

function ItemLinha({ item, index, editando, onEdit, onRemove }) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <li className={`${styles.item} ${editando ? styles.itemEditing : ''}`}>
      <span className={styles.itemNum} aria-hidden="true">{index + 1}</span>
      <div className={styles.itemInfo}>
        <span className={styles.itemName}>{item.productName}</span>
        {item.description && <span className={styles.itemDesc}>{item.description}</span>}
        {(item.oldSystemCode || item.newSystemCode) && (
          <span className={styles.itemCodes}>
            {item.oldSystemCode && <span>Seven {item.oldSystemCode}</span>}
            {item.newSystemCode && <span>Peon {item.newSystemCode}</span>}
          </span>
        )}
      </div>
      <span className={styles.itemQty}>
        {formatarQtd(item.quantity)} <span className={styles.itemUnit}>{item.unitOfMeasure}</span>
      </span>
      <div className={styles.itemActions}>
        {confirmando ? (
          <span className={styles.delConfirm} role="group" aria-label={`Remover ${item.productName}?`}>
            <button type="button" className={styles.delYes} onClick={() => onRemove(index)}>Remover</button>
            <button type="button" className={styles.delNo} onClick={() => setConfirmando(false)}>Manter</button>
          </span>
        ) : (
          <>
            <button type="button" className={styles.rowBtn} onClick={() => onEdit(index)} title="Editar item">
              <IconEdit /><span className="sr-only">Editar {item.productName}</span>
            </button>
            <button type="button" className={`${styles.rowBtn} ${styles.rowBtnDel}`} onClick={() => setConfirmando(true)} title="Remover item">
              <IconTrash /><span className="sr-only">Remover {item.productName}</span>
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export default function SolicitacaoForm() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user }  = useAuth()
  const autoRestaurar = Boolean(location.state?.restoreDraft)
  const [almoxarifadoId, setAlmoxarifadoId] = useState(() => autoRestaurar ? (lerRascunho()?.almoxarifadoId || '') : '')
  const [almoxarifados, setAlmoxarifados]   = useState([])
  const [almoxCarregado, setAlmoxCarregado] = useState(false)
  const [fornecedor, setFornecedor]         = useState(() => autoRestaurar ? (lerRascunho()?.fornecedor || '') : '')
  const [descricao, setDescricao]           = useState(() => autoRestaurar ? (lerRascunho()?.descricao || '') : '')
  const [items, setItems]                   = useState(() => autoRestaurar ? comUid(lerRascunho()?.items) : [])
  const [formItem, setFormItem]             = useState(ITEM_VAZIO)
  const [editIndex, setEditIndex]           = useState(null)
  const [enviando, setEnviando]             = useState(false)
  const [erro, setErro]                     = useState(null)
  const [rascunho, setRascunho]             = useState(() => autoRestaurar ? null : lerRascunho())
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  useEffect(() => { document.title = 'Nova solicitação | Fluvimar' }, [])

  const canCreate = hasPerm(user, PERMS.CRIAR_SOLIC)

  useEffect(() => {
    if (rascunho) return
    const temConteudo = almoxarifadoId || fornecedor.trim() || items.length > 0
    if (!temConteudo) {
      descartarRascunho()
      return
    }
    const t = setTimeout(() => salvarRascunho({ almoxarifadoId, fornecedor, descricao, items }), 400)
    return () => clearTimeout(t)
  }, [almoxarifadoId, fornecedor, descricao, items, rascunho])

  function restaurarRascunhoPendente() {
    setAlmoxarifadoId(rascunho.almoxarifadoId || '')
    setFornecedor(rascunho.fornecedor || '')
    setDescricao(rascunho.descricao || '')
    setItems(comUid(rascunho.items))
    setRascunho(null)
  }

  function descartarRascunhoPendente() {
    descartarRascunho()
    setRascunho(null)
  }

  useEffect(() => {
    if (!canCreate) return
    api.get('/api/almoxarifados/me')
      .then(res => {
        const ativos = res.data.filter(a => a.isActive)
        setAlmoxarifados(ativos)
        if (ativos.length === 1) setAlmoxarifadoId(ativos[0].id)
      })
      .catch(() => setErro('Não foi possível carregar seus almoxarifados. Recarregue a página para tentar de novo.'))
      .finally(() => setAlmoxCarregado(true))
  }, [canCreate])

  if (!canCreate) return <Navigate to="/" replace />

  function changeFormItem(field, value) { setFormItem(prev => ({ ...prev, [field]: value })) }

  function confirmarItem() {
    if (editIndex !== null) {
      setItems(prev => prev.map((it, i) => i === editIndex ? formItem : it))
    } else {
      setItems(prev => [...prev, { ...formItem, uid: novoUid() }])
    }
    setFormItem(ITEM_VAZIO)
    setEditIndex(null)
  }

  function editarItem(index) {
    setFormItem({ ...ITEM_VAZIO, ...items[index] })
    setEditIndex(index)
  }

  function cancelarEdicao() {
    setFormItem(ITEM_VAZIO)
    setEditIndex(null)
  }

  function removerItem(index) {
    setItems(prev => prev.filter((_, i) => i !== index))
    if (editIndex === index) cancelarEdicao()
    else if (editIndex !== null && index < editIndex) setEditIndex(editIndex - 1)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!almoxarifadoId || !fornecedor.trim() || items.length === 0) return
    setShowSubmitConfirm(true)
  }

  async function confirmarEnvio() {
    setEnviando(true); setErro(null)
    try {
      const res = await api.post('/api/purchase-requests', {
        almoxarifadoId,
        supplier: fornecedor.trim(),
        description: descricao.trim() || null,
        items: items.map(item => ({
          productName:   item.productName,
          description:   item.description   || null,
          quantity:      parseFloat(item.quantity),
          unitOfMeasure: item.unitOfMeasure,
          oldSystemCode: item.oldSystemCode || null,
          newSystemCode: item.newSystemCode || null,
        })),
      })
      descartarRascunho()
      const num = res.data?.requestNumber
      navigate('/', { state: { toast: `Solicitação${num ? ` ${num}` : ''} enviada.` } })
    } catch (err) {
      setShowSubmitConfirm(false)
      setErro(err.response?.data?.message || err.response?.data?.title || 'Não foi possível enviar a solicitação. Seus dados continuam aqui; tente enviar de novo.')
    } finally { setEnviando(false) }
  }

  function descartarSolicitacao() {
    descartarRascunho()
    navigate('/')
  }

  function salvarComoRascunhoESair() {
    const temConteudo = almoxarifadoId || fornecedor.trim() || items.length > 0
    if (temConteudo) salvarRascunho({ almoxarifadoId, fornecedor, descricao, items })
    navigate('/', { state: { toast: 'Rascunho salvo. Você pode continuar de onde parou em até 24 horas.' } })
  }

  const almoxEscolhido = almoxarifados.find(a => a.id === almoxarifadoId)
  const pendencias = [
    { id: 'almox', ok: !!almoxarifadoId,    label: 'Almoxarifado de destino' },
    { id: 'forn',  ok: !!fornecedor.trim(), label: 'Fornecedor' },
    { id: 'itens', ok: items.length > 0,    label: items.length > 0 ? contarItens(items.length) : 'Pelo menos 1 item' },
  ]
  const podeEnviar = pendencias.every(p => p.ok)

  return (
    <div className={styles.page}>
      <header className={styles.pageHead}>
        <Link to="/" className={styles.backLink}><IconBack /> Solicitações</Link>
        <h1 className={styles.pageTitle}>Nova solicitação de compra</h1>
      </header>

      {rascunho && (
        <div className={styles.draftBanner}>
          <p className={styles.draftBannerText}>
            <strong>Há um rascunho salvo às {new Date(rascunho.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.</strong>{' '}
            Quer continuar de onde parou?
          </p>
          <span className={styles.draftBannerActions}>
            <Button size="sm" onClick={restaurarRascunhoPendente}>Restaurar rascunho</Button>
            <button type="button" className={styles.draftBtnDiscard} onClick={descartarRascunhoPendente}>Descartar</button>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className={styles.layout}>

        <section className={styles.itemsPanel} aria-labelledby="sec-itens">
          <div className={styles.panelHead}>
            <h2 id="sec-itens" className={styles.panelTitle}>Itens</h2>
            <span className={styles.panelCount} aria-live="polite">{contarItens(items.length)}</span>
          </div>

          <ItemComposer
            value={formItem}
            onChange={changeFormItem}
            onConfirm={confirmarItem}
            onCancelEdit={cancelarEdicao}
            editing={editIndex !== null ? editIndex + 1 : 0}
          />

          {items.length > 0 ? (
            <ol className={styles.itemList}>
              {items.map((item, i) => (
                <ItemLinha
                  key={item.uid ?? i}
                  item={item}
                  index={i}
                  editando={editIndex === i}
                  onEdit={editarItem}
                  onRemove={removerItem}
                />
              ))}
            </ol>
          ) : (
            <p className={styles.itemsEmpty}>Nenhum item adicionado.</p>
          )}
        </section>

        <div className={styles.aside}>
          <section className={styles.slip} aria-labelledby="sec-pedido">
            <h2 id="sec-pedido" className={styles.panelTitle}>Dados do pedido</h2>

            <div className={styles.field}>
              <span id="lbl-almox" className={styles.label}>
                Almoxarifado de destino <span className={styles.req} aria-hidden="true">*</span>
              </span>

              {!almoxCarregado && <p className={styles.hint} role="status">Carregando seus almoxarifados…</p>}

              {almoxCarregado && almoxarifados.length === 0 && !erro && (
                <p className={styles.hint}>
                  Você não está vinculado a nenhum almoxarifado ativo. Peça a um administrador para liberar o acesso.
                </p>
              )}

              {almoxarifados.length === 1 && (
                <p className={styles.almoxFixo}>
                  <IconPin />
                  <span className={styles.almoxName}>{almoxarifados[0].name}</span>
                  <span className={styles.almoxCode}>{almoxarifados[0].code}</span>
                </p>
              )}

              {almoxarifados.length > 1 && almoxarifados.length <= 5 && (
                <div className={styles.almoxList} role="radiogroup" aria-labelledby="lbl-almox">
                  {almoxarifados.map(a => {
                    const ativo = almoxarifadoId === a.id
                    return (
                      <label key={a.id} className={`${styles.almoxOption} ${ativo ? styles.almoxOptionActive : ''}`}>
                        <input
                          type="radio" name="almox" value={a.id}
                          checked={ativo}
                          onChange={() => setAlmoxarifadoId(a.id)}
                          className={styles.almoxInput}
                        />
                        <span className={styles.almoxName}>{a.name}</span>
                        <span className={styles.almoxCode}>{a.code}</span>
                      </label>
                    )
                  })}
                </div>
              )}

              {almoxarifados.length > 5 && (
                <Select
                  value={almoxarifadoId}
                  onChange={setAlmoxarifadoId}
                  ariaLabelledby="lbl-almox"
                  placeholder="Escolha o almoxarifado"
                  options={almoxarifados.map(a => ({ value: a.id, label: a.name, hint: a.code }))}
                />
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="fornecedor" className={styles.label}>
                Fornecedor <span className={styles.req} aria-hidden="true">*</span>
              </label>
              <input
                id="fornecedor"
                name="fornecedor"
                className={styles.input}
                type="text"
                placeholder="Razão social ou nome fantasia"
                value={fornecedor}
                maxLength={255}
                autoComplete="organization"
                onChange={e => setFornecedor(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="descricao" className={styles.label}>
                Observações <span className={styles.optional}>opcional</span>
              </label>
              <textarea
                id="descricao"
                name="descricao"
                className={`${styles.input} ${styles.textarea}`}
                rows={3}
                placeholder="Prazo, motivo ou detalhes da compra"
                value={descricao}
                maxLength={2000}
                onChange={e => setDescricao(e.target.value)}
              />
            </div>
          </section>

          <section className={styles.sendBox} aria-label="Enviar solicitação">
            {erro && (
              <div className={styles.erroBox} role="alert">{erro}</div>
            )}

            <ul className={styles.checklist}>
              {pendencias.map(p => (
                <li key={p.id} className={p.ok ? styles.checkOk : styles.checkPending}>
                  <span className={styles.checkMark} aria-hidden="true">{p.ok && <IconCheck />}</span>
                  <span>{p.label}</span>
                  <span className="sr-only">{p.ok ? '(preenchido)' : '(pendente)'}</span>
                </li>
              ))}
            </ul>

            <Button type="submit" disabled={!podeEnviar} loading={enviando} className={styles.submitBtn}>
              Enviar solicitação
            </Button>
            <button type="button" className={styles.cancelLink} onClick={() => setShowCancelConfirm(true)}>
              Sair sem enviar
            </button>
          </section>
        </div>
      </form>

      <ConfirmModal
        open={showCancelConfirm}
        title="Sair sem enviar?"
        message="Você pode salvar o que preencheu como rascunho e continuar depois (fica disponível por 24 horas), ou descartar tudo."
        cancelLabel="Continuar editando"
        extraLabel="Descartar tudo"
        confirmLabel="Salvar rascunho e sair"
        onCancel={() => setShowCancelConfirm(false)}
        onExtra={descartarSolicitacao}
        onConfirm={salvarComoRascunhoESair}
      />

      <ConfirmModal
        open={showSubmitConfirm}
        title="Enviar solicitação?"
        message={`${contarItens(items.length)} do fornecedor "${fornecedor.trim()}"${almoxEscolhido ? ` para ${almoxEscolhido.name}` : ''}. Depois de enviada, a solicitação segue para cotação.`}
        confirmLabel="Enviar solicitação"
        cancelLabel="Revisar"
        loading={enviando}
        onConfirm={confirmarEnvio}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </div>
  )
}
