import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import ConfirmModal from '../components/ConfirmModal'
import Button from '../components/Button'
import Badge from '../components/Badge'
import { lerRascunho, salvarRascunho, descartarRascunho } from '../utils/rascunhoSolicitacao'
import styles from './SolicitacaoForm.module.css'

const UNIDADES = ['UN','CX','KG','G','L','ML','M','CM','M2','M3','PC','PR','DZ','PCT','RL','GL','SC','TN']
const ITEM_VAZIO = { productName: '', description: '', oldSystemCode: '', newSystemCode: '', quantity: '', unitOfMeasure: 'UN' }

function IconPlus() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  )
}
function IconTrash() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  )
}
function IconEdit() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  )
}

// ── Linha inline de edição na tabela ────────────────
function ItemFormRow({ value, onChange, onConfirm, onCancel, isEditing }) {
  const prodRef = useRef(null)
  const [rowErrors, setRowErrors] = useState({ productName: null, quantity: null })

  useEffect(() => { prodRef.current?.focus() }, [])

  function handleConfirm() {
    const errs = {}
    if (!value.productName.trim()) errs.productName = 'Nome do produto é obrigatório.'
    if (!(parseFloat(value.quantity) > 0)) errs.quantity = 'Quantidade deve ser maior que zero.'
    if (Object.keys(errs).length > 0) { setRowErrors(errs); return }
    onConfirm()
  }

  function handleKey(e) {
    if (e.key === 'Escape') onCancel()
    if (e.key === 'Enter') { e.preventDefault(); handleConfirm() }
  }

  function changeField(field, val) {
    onChange(field, val)
    if (rowErrors[field]) setRowErrors(p => ({ ...p, [field]: null }))
  }

  function blurProductName() {
    if (!value.productName.trim()) setRowErrors(p => ({ ...p, productName: 'Nome do produto é obrigatório.' }))
  }

  function blurQuantity() {
    if (!(parseFloat(value.quantity) > 0)) setRowErrors(p => ({ ...p, quantity: 'Quantidade deve ser maior que zero.' }))
  }

  return (
    <tr className={styles.formRow} onKeyDown={handleKey}>
      <td className={styles.tdNum} />
      <td className={styles.tdProd}>
        <input
          ref={prodRef}
          className={`${styles.inlineInput} ${rowErrors.productName ? styles.inlineInputError : ''}`}
          placeholder="Nome do produto *"
          value={value.productName}
          maxLength={255}
          onChange={e => changeField('productName', e.target.value)}
          onBlur={blurProductName}
        />
        {rowErrors.productName && <span className={styles.rowFieldErr}>{rowErrors.productName}</span>}
        <input
          className={`${styles.inlineInput} ${styles.inlineInputSub}`}
          placeholder="Descrição / especificação (opcional)"
          value={value.description}
          onChange={e => onChange('description', e.target.value)}
        />
      </td>
      <td className={styles.tdCode}>
        <input
          className={styles.inlineInput}
          placeholder="—"
          value={value.oldSystemCode}
          onChange={e => onChange('oldSystemCode', e.target.value)}
        />
      </td>
      <td className={styles.tdCode}>
        <input
          className={styles.inlineInput}
          placeholder="—"
          value={value.newSystemCode}
          onChange={e => onChange('newSystemCode', e.target.value)}
        />
      </td>
      <td className={styles.tdQty}>
        <input
          className={`${styles.inlineInput} ${styles.inlineInputQty} ${rowErrors.quantity ? styles.inlineInputError : ''}`}
          type="number"
          step="0.001"
          min="0.001"
          placeholder="0"
          value={value.quantity}
          onChange={e => changeField('quantity', e.target.value)}
          onBlur={blurQuantity}
        />
        {rowErrors.quantity && <span className={styles.rowFieldErr}>{rowErrors.quantity}</span>}
      </td>
      <td className={styles.tdUnit}>
        <select
          className={styles.inlineSelect}
          value={value.unitOfMeasure}
          onChange={e => onChange('unitOfMeasure', e.target.value)}
        >
          {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
      </td>
      <td className={styles.tdAct}>
        <button type="button" className={styles.btnConfirmRow} onClick={handleConfirm}>
          {isEditing ? 'Salvar' : 'Adicionar'}
        </button>
        <button type="button" className={styles.btnCancelRow} onClick={onCancel}>
          Cancelar
        </button>
      </td>
    </tr>
  )
}

// ── Linha de item adicionado ────────────────────────
function ItemRow({ item, index, onEdit, onRemove }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <tr className={styles.itemRow}>
      <td className={styles.tdNum}>{index + 1}</td>
      <td className={styles.tdProd}>
        <span className={styles.itemName}>{item.productName}</span>
        {item.description && <span className={styles.itemDesc}>{item.description}</span>}
      </td>
      <td className={styles.tdCode}>
        <span className={styles.codeVal}>{item.oldSystemCode || <span className={styles.dash}>—</span>}</span>
      </td>
      <td className={styles.tdCode}>
        <span className={styles.codeVal}>{item.newSystemCode || <span className={styles.dash}>—</span>}</span>
      </td>
      <td className={styles.tdQty}>
        <span className={styles.qtyVal}>{item.quantity}</span>
      </td>
      <td className={styles.tdUnit}>
        <span className={styles.unitVal}>{item.unitOfMeasure}</span>
      </td>
      <td className={styles.tdAct}>
        {confirming ? (
          <span className={styles.delConfirm}>
            Remover?{' '}
            <button type="button" className={styles.delYes} onClick={() => onRemove(index)}>Sim</button>
            {' '}
            <button type="button" className={styles.delNo} onClick={() => setConfirming(false)}>Não</button>
          </span>
        ) : (
          <>
            <button type="button" className={styles.rowBtn} onClick={() => onEdit(index)} title="Editar item" aria-label="Editar item">
              <IconEdit />
            </button>
            <button type="button" className={`${styles.rowBtn} ${styles.rowBtnDel}`} onClick={() => setConfirming(true)} title="Remover item" aria-label="Remover item">
              <IconTrash />
            </button>
          </>
        )}
      </td>
    </tr>
  )
}

// ── Página principal ────────────────────────────────
export default function SolicitacaoForm() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user }  = useAuth()
  // Quando o usuário chega pelo aviso de rascunho pendente na lista (location.state.restoreDraft),
  // os campos já nascem preenchidos com o rascunho — sem precisar confirmar de novo.
  const autoRestaurar = Boolean(location.state?.restoreDraft)
  const [almoxarifadoId, setAlmoxarifadoId] = useState(() => autoRestaurar ? (lerRascunho()?.almoxarifadoId || '') : '')
  const [almoxarifados, setAlmoxarifados]   = useState([])
  const [fornecedor, setFornecedor]         = useState(() => autoRestaurar ? (lerRascunho()?.fornecedor || '') : '')
  const [descricao, setDescricao]           = useState(() => autoRestaurar ? (lerRascunho()?.descricao || '') : '')
  const [items, setItems]                   = useState(() => autoRestaurar ? (lerRascunho()?.items || []) : [])
  const [formItem, setFormItem]             = useState(null)
  const [enviando, setEnviando]             = useState(false)
  const [erro, setErro]                     = useState(null)
  const [rascunho, setRascunho]             = useState(() => autoRestaurar ? null : lerRascunho())
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  useEffect(() => { document.title = 'Nova Solicitação | Fluvimar' }, [])

  const canCreate = hasPerm(user, PERMS.CRIAR_SOLIC)

  // Salva automaticamente um rascunho da solicitação em andamento (localStorage),
  // enquanto o usuário decide o que fazer com um rascunho anterior pendente ele não é sobrescrito.
  useEffect(() => {
    if (rascunho) return
    const temConteudo = almoxarifadoId || fornecedor.trim() || items.length > 0
    if (!temConteudo) {
      descartarRascunho()
      return
    }
    salvarRascunho({ almoxarifadoId, fornecedor, descricao, items })
  }, [almoxarifadoId, fornecedor, descricao, items, rascunho])

  function restaurarRascunhoPendente() {
    setAlmoxarifadoId(rascunho.almoxarifadoId || '')
    setFornecedor(rascunho.fornecedor || '')
    setDescricao(rascunho.descricao || '')
    setItems(rascunho.items || [])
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
      .catch(() => setErro('Erro ao carregar almoxarifados.'))
  }, [])

  if (!canCreate) return <Navigate to="/" replace />

  function handleAlmoxChange(id) { setAlmoxarifadoId(id) }

  function abrirNovoItem()    { if (!formItem) setFormItem({ ...ITEM_VAZIO }) }
  function abrirEdicao(index) { setFormItem({ ...items[index], _editIndex: index }) }
  function removerItem(index) { setItems(prev => prev.filter((_, i) => i !== index)) }
  function changeFormItem(field, value) { setFormItem(prev => ({ ...prev, [field]: value })) }

  function confirmarItem() {
    if (!formItem) return
    const { _editIndex, ...item } = formItem
    if (_editIndex !== undefined) {
      setItems(prev => prev.map((it, i) => i === _editIndex ? item : it))
    } else {
      setItems(prev => [...prev, item])
    }
    setFormItem(null)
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
      navigate('/', { state: { toast: `Solicitação${num ? ` ${num}` : ''} criada com sucesso!` } })
    } catch (err) {
      setShowSubmitConfirm(false)
      setErro(err.response?.data?.message || err.response?.data?.title || 'Erro ao enviar solicitação.')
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

  return (
    <div className={styles.page}>
      <form onSubmit={handleSubmit} noValidate>

        {/* ── Cabeçalho ── */}
        <div className={styles.pageHead}>
          <Button variant="link" tone="neutral" onClick={() => navigate('/')}>← Voltar</Button>
          <div className={styles.pageTitleWrap}>
            <Badge tone="info">Etapa 1</Badge>
            <h1 className={styles.pageTitle}>Nova Solicitação de Compra</h1>
          </div>
        </div>

        {/* ── Rascunho salvo ── */}
        {rascunho && (
          <div className={styles.draftBanner}>
            <Badge tone="warning">Rascunho</Badge>
            <span className={styles.draftBannerText}>
              Salvo às {new Date(rascunho.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Deseja continuar de onde parou?
            </span>
            <span className={styles.draftBannerActions}>
              <Button variant="link" onClick={restaurarRascunhoPendente}>Restaurar</Button>
              <button type="button" className={styles.draftBtnDiscard} onClick={descartarRascunhoPendente}>Descartar</button>
            </span>
          </div>
        )}

        {/* ── Almoxarifado ── */}
        <div className={styles.fieldSection}>
          <span className={styles.fieldSectionLabel}>Almoxarifado <span className={styles.req}>*</span></span>

          {almoxarifados.length === 0 && (
            <span className={styles.loading}>Carregando...</span>
          )}

          {almoxarifados.length > 0 && almoxarifados.length <= 8 && (
            <div className={styles.almoxRow}>
              {almoxarifados.map(a => (
                <label
                  key={a.id}
                  className={`${styles.almoxOption} ${almoxarifadoId === a.id ? styles.almoxOptionActive : ''}`}
                >
                  <input
                    type="radio" name="almox" value={a.id}
                    checked={almoxarifadoId === a.id}
                    onChange={() => handleAlmoxChange(a.id)}
                    className={styles.srOnly}
                  />
                  <span className={`${styles.almoxRadio} ${almoxarifadoId === a.id ? styles.almoxRadioChecked : ''}`}>
                    {almoxarifadoId === a.id && <span className={styles.almoxDot} />}
                  </span>
                  <span className={styles.almoxLabel}>
                    {a.name} <span className={styles.almoxCode}>{a.code}</span>
                  </span>
                </label>
              ))}
            </div>
          )}

          {almoxarifados.length > 8 && (
            <select
              className={styles.topSelect}
              value={almoxarifadoId}
              onChange={e => handleAlmoxChange(e.target.value)}
            >
              <option value="">Selecione o almoxarifado</option>
              {almoxarifados.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
              ))}
            </select>
          )}
        </div>

        {/* ── Fornecedor ── */}
        <div className={styles.fieldSection}>
          <span className={styles.fieldSectionLabel}>Fornecedor <span className={styles.req}>*</span></span>
          <input
            className={styles.fornecedorInput}
            type="text"
            placeholder="Nome do fornecedor"
            value={fornecedor}
            maxLength={255}
            onChange={e => setFornecedor(e.target.value)}
            required
          />
        </div>

        {/* ── Descrição do pedido ── */}
        <div className={styles.fieldSection}>
          <span className={styles.fieldSectionLabel}>Descrição do pedido</span>
          <textarea
            className={styles.descricaoInput}
            rows={2}
            placeholder="Observações gerais sobre este pedido (opcional)"
            value={descricao}
            maxLength={2000}
            onChange={e => setDescricao(e.target.value)}
          />
        </div>

        {/* ── Barra "+ Adicionar item" ── */}
        <div className={styles.itemsBar}>
          <Button
            variant="link"
            className={styles.addLink}
            onClick={abrirNovoItem}
            disabled={!!formItem}
          >
            <IconPlus /> Adicionar item
          </Button>
        </div>

        {/* ── Tabela de itens ── */}
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thNum}>Nº</th>
                <th className={styles.thProd}>Produto</th>
                <th className={styles.thCode}>Cód. Seven</th>
                <th className={styles.thCode}>Cód. Peon</th>
                <th className={styles.thQty}>Quantidade</th>
                <th className={styles.thUnit}>Unidade</th>
                <th className={styles.thAct}></th>
              </tr>
            </thead>
            <tbody>

              {/* Linha de adição/edição */}
              {formItem && (
                <ItemFormRow
                  value={formItem}
                  onChange={changeFormItem}
                  onConfirm={confirmarItem}
                  onCancel={() => setFormItem(null)}
                  isEditing={formItem._editIndex !== undefined}
                />
              )}

              {/* Itens existentes */}
              {items.map((item, i) => (
                <ItemRow
                  key={i}
                  item={item}
                  index={i}
                  onEdit={abrirEdicao}
                  onRemove={removerItem}
                />
              ))}

              {/* Estado vazio */}
              {items.length === 0 && !formItem && (
                <tr>
                  <td colSpan={7} className={styles.emptyCell}>
                    Nenhum item adicionado. Clique em <strong>Adicionar item</strong> para começar.
                  </td>
                </tr>
              )}

            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className={styles.tfootLeft}>
                  {items.length} {items.length === 1 ? 'item' : 'itens'}
                </td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* ── Erro de API ── */}
        {erro && (
          <div className={styles.erroBox}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {erro}
          </div>
        )}

        {/* ── Rodapé ── */}
        <div className={styles.bottomBar}>
          <Button variant="link" tone="neutral" onClick={() => setShowCancelConfirm(true)}>
            Cancelar
          </Button>
          <div className={styles.submitWrap}>
            <div className={styles.checklist}>
              <span className={almoxarifadoId ? styles.checkOk : styles.checkPending}>
                {almoxarifadoId ? '✓' : '○'} Almoxarifado
              </span>
              <span className={fornecedor.trim() ? styles.checkOk : styles.checkPending}>
                {fornecedor.trim() ? '✓ Fornecedor' : '○ Fornecedor'}
              </span>
              <span className={items.length > 0 ? styles.checkOk : styles.checkPending}>
                {items.length > 0
                  ? `✓ ${items.length} ${items.length === 1 ? 'item' : 'itens'}`
                  : '○ Adicionar itens'}
              </span>
            </div>
            <Button
              type="submit"
              disabled={!almoxarifadoId || !fornecedor.trim() || items.length === 0}
              loading={enviando}
            >
              Avançar
            </Button>
          </div>
        </div>

      </form>

      <ConfirmModal
        open={showCancelConfirm}
        title="Cancelar solicitação?"
        message="Você pode salvar os dados preenchidos como rascunho e continuar depois (disponível por 24 horas), ou descartar tudo definitivamente."
        cancelLabel="Continuar editando"
        extraLabel="Descartar tudo"
        confirmLabel="Salvar como rascunho"
        onCancel={() => setShowCancelConfirm(false)}
        onExtra={descartarSolicitacao}
        onConfirm={salvarComoRascunhoESair}
      />

      <ConfirmModal
        open={showSubmitConfirm}
        title="Confirmar solicitação de compra?"
        message={`Você está enviando ${items.length} ${items.length === 1 ? 'item' : 'itens'} para o fornecedor "${fornecedor.trim()}". Após confirmar, a solicitação será registrada.`}
        confirmLabel="Confirmar envio"
        cancelLabel="Voltar"
        loading={enviando}
        onConfirm={confirmarEnvio}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </div>
  )
}
