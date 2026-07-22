import { useEffect, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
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
      .catch(() => alert('Erro ao carregar solicitação.'))
      .finally(() => setLoading(false))
  }, [id, isEditing])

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
      alert(msg)
    } finally {
      setSalvando(false)
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.titulo}>{isEditing ? 'Editar Solicitação de NFE' : 'Nova Solicitação de Lançamento de NFE'}</h1>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.grid}>

            <div className={styles.field}>
              <label className={styles.label}>Tipo de Lançamento *</label>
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
                <label className={styles.label}>Número da NFE *</label>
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
              <label className={styles.label}>Fornecedor *</label>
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
              <label className={styles.label}>Prioridade *</label>
              <select
                className={styles.input}
                value={form.prioridade}
                onChange={e => setForm(prev => ({ ...prev, prioridade: e.target.value }))}
              >
                {PRIORIDADES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label}>Vincular a uma Solicitação de Compras (opcional)</label>
              <select
                className={styles.input}
                value={form.purchaseRequestId}
                onChange={e => setForm(prev => ({ ...prev, purchaseRequestId: e.target.value }))}
              >
                <option value="">Nenhuma</option>
                {pedidos.map(p => (
                  <option key={p.id} value={p.id}>Nº {p.requestNumber} — {p.supplier}</option>
                ))}
              </select>
            </div>

          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.btnCancelar}
              onClick={() => navigate(isEditing ? `/nfe/${id}` : '/nfe')}>
              Cancelar
            </button>
            <button type="submit" className={styles.btnSalvar} disabled={salvando}>
              {salvando ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Solicitação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
