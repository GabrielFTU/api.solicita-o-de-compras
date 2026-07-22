import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import Button from '../components/Button'
import Toast from '../components/Toast'
import styles from './NfeRequestForm.module.css'

const PRIORIDADES = [
  { value: 'MuitoBaixa', label: 'Muito baixa' },
  { value: 'Baixa',      label: 'Baixa' },
  { value: 'Normal',     label: 'Normal' },
  { value: 'Alta',       label: 'Alta' },
  { value: 'Urgente',    label: 'Urgente' },
]

const vazio = {
  tipoLancamento:    'Nfe',
  nfeNumero:         '',
  fornecedor:        '',
  prioridade:        'Normal',
  purchaseRequestId: '',
}

export default function NfeRequestForm() {
  const { user } = useAuth()
  if (!hasPerm(user, PERMS.CRIAR_NFE)) return <Navigate to="/" replace />

  const { id }    = useParams()
  const navigate  = useNavigate()
  const isEditing = Boolean(id)

  const [form,     setForm]     = useState(vazio)
  const [pedidos,  setPedidos]  = useState([])
  const [loading,  setLoading]  = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erros,    setErros]    = useState({})
  const [erro,     setErro]     = useState(null)
  const [pedidoQuery,  setPedidoQuery]  = useState('')
  const [pedidoAberto, setPedidoAberto] = useState(false)
  const pedidoRef = useRef(null)

  useEffect(() => {
    document.title = (isEditing ? 'Editar Solicitação de NFE' : 'Nova Solicitação de NFE') + ' | Fluvimar'
  }, [isEditing])

  useEffect(() => {
    api.get('/api/purchase-requests', { params: { page: 1, pageSize: 200 } })
      .then(res => setPedidos(res.data.items ?? res.data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEditing) return
    setLoading(true)
    api.get(`/api/nfe-requests/${id}`)
      .then(res => {
        const n = res.data
        setForm({
          tipoLancamento:    n.tipoLancamento,
          nfeNumero:         n.nfeNumero ?? '',
          fornecedor:        n.fornecedor,
          prioridade:        n.prioridade,
          purchaseRequestId: n.purchaseRequestId ?? '',
        })
      })
      .catch(() => setErro('Erro ao carregar solicitação.'))
      .finally(() => setLoading(false))
  }, [id, isEditing])

  useEffect(() => {
    if (!pedidoAberto) return
    function handleClickOutside(e) {
      if (pedidoRef.current && !pedidoRef.current.contains(e.target)) setPedidoAberto(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [pedidoAberto])

  const pedidoSelecionado = pedidos.find(p => String(p.id) === String(form.purchaseRequestId))
  const pedidoLabel = p => `Nº ${p.requestNumber} — ${p.supplier}`
  const pedidosFiltrados = pedidos.filter(p => {
    if (!pedidoQuery) return true
    const q = pedidoQuery.toLowerCase()
    return String(p.requestNumber).toLowerCase().includes(q) || p.supplier?.toLowerCase().includes(q)
  })

  function selecionarPedido(id) {
    setForm(prev => ({ ...prev, purchaseRequestId: id }))
    setPedidoAberto(false)
    setPedidoQuery('')
  }

  function validar() {
    const e = {}
    if (form.tipoLancamento === 'Nfe' && !form.nfeNumero.trim()) e.nfeNumero = 'Campo obrigatório para lançamentos do tipo NFE.'
    if (!form.fornecedor.trim()) e.fornecedor = 'Campo obrigatório.'
    setErros(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validar()) return
    setSalvando(true)
    const payload = {
      tipoLancamento:    form.tipoLancamento,
      nfeNumero:         form.tipoLancamento === 'Nfe' ? form.nfeNumero.trim() : null,
      fornecedor:        form.fornecedor.trim(),
      prioridade:        form.prioridade,
      purchaseRequestId: form.purchaseRequestId || null,
    }
    try {
      if (isEditing) {
        await api.put(`/api/nfe-requests/${id}`, payload)
        navigate(`/nfe/${id}`)
      } else {
        const res = await api.post('/api/nfe-requests', payload)
        navigate(`/nfe/${res.data.id}`)
      }
    } catch (err) {
      const msg = err.response?.data?.message ?? err.response?.data?.title ?? 'Erro ao salvar solicitação.'
      setErro(msg)
    } finally {
      setSalvando(false)
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>

  return (
    <div className={styles.page}>
      <Toast message={erro} tone="error" onClose={() => setErro(null)} />
      <div className={styles.card}>
        <h1 className={styles.titulo}>{isEditing ? 'Editar Solicitação de NFE' : 'Nova Solicitação de Lançamento de NFE'}</h1>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.grid}>

            <div className={styles.field}>
              <label className={styles.label}>Tipo de Lançamento <span className={styles.required}>*</span></label>
              <div className={styles.radioGroup}>
                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="tipoLancamento"
                    checked={form.tipoLancamento === 'Nfe'}
                    onChange={() => setForm(prev => ({ ...prev, tipoLancamento: 'Nfe' }))}
                  />
                  NFE
                </label>
                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="tipoLancamento"
                    checked={form.tipoLancamento === 'Outro'}
                    onChange={() => setForm(prev => ({ ...prev, tipoLancamento: 'Outro' }))}
                  />
                  Outro (romaneio, etc.)
                </label>
              </div>
            </div>

            {form.tipoLancamento === 'Nfe' && (
              <div className={styles.field}>
                <label className={styles.label}>Número da NFE <span className={styles.required}>*</span></label>
                <input
                  type="text"
                  className={`${styles.input} ${erros.nfeNumero ? styles.inputError : ''}`}
                  value={form.nfeNumero}
                  onChange={e => setForm(prev => ({ ...prev, nfeNumero: e.target.value }))}
                  placeholder="Número da nota fiscal"
                  maxLength={50}
                />
                {erros.nfeNumero && <span className={styles.erro}>{erros.nfeNumero}</span>}
              </div>
            )}

            <div className={`${styles.field} ${styles.fieldWide}`}>
              <label className={styles.label}>Fornecedor <span className={styles.required}>*</span></label>
              <input
                type="text"
                className={`${styles.input} ${erros.fornecedor ? styles.inputError : ''}`}
                value={form.fornecedor}
                onChange={e => setForm(prev => ({ ...prev, fornecedor: e.target.value }))}
                placeholder="Nome do fornecedor"
                maxLength={200}
              />
              {erros.fornecedor && <span className={styles.erro}>{erros.fornecedor}</span>}
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Prioridade <span className={styles.required}>*</span></label>
              <select
                className={styles.input}
                value={form.prioridade}
                onChange={e => setForm(prev => ({ ...prev, prioridade: e.target.value }))}
              >
                {PRIORIDADES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`} ref={pedidoRef}>
              <label className={styles.label}>Vincular a uma Solicitação de Compras (opcional)</label>
              <input
                type="text"
                className={styles.input}
                autoComplete="off"
                placeholder="Digite para buscar por número ou fornecedor..."
                value={pedidoAberto ? pedidoQuery : (pedidoSelecionado ? pedidoLabel(pedidoSelecionado) : '')}
                onFocus={() => { setPedidoAberto(true); setPedidoQuery(pedidoSelecionado ? pedidoLabel(pedidoSelecionado) : '') }}
                onChange={e => setPedidoQuery(e.target.value)}
              />
              {pedidoAberto && (
                <div className={styles.pedidoDropdown}>
                  <button type="button" className={styles.pedidoOption} onMouseDown={() => selecionarPedido('')}>
                    Nenhuma
                  </button>
                  {pedidosFiltrados.length === 0 && <div className={styles.pedidoVazio}>Nenhum resultado</div>}
                  {pedidosFiltrados.map(p => (
                    <button
                      type="button"
                      key={p.id}
                      className={styles.pedidoOption}
                      onMouseDown={() => selecionarPedido(p.id)}
                    >
                      {pedidoLabel(p)}
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>

          <div className={styles.actions}>
            <Button
              variant="secondary"
              onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" loading={salvando}>
              {isEditing ? 'Salvar Alterações' : 'Criar Solicitação'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
