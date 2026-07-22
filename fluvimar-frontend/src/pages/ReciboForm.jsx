import { useEffect, useState, useCallback } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import {
  valorPorExtenso,
  formatarCpfCnpj,
  detectarTipoDoc,
  validarDocumento,
  mascaraMoeda,
  parseMoeda,
} from '../utils/recibos'
import Button from '../components/Button'
import Toast from '../components/Toast'
import styles from './ReciboForm.module.css'

const hoje = () => new Date().toISOString().slice(0, 10)

const vazio = {
  emitterName:  '',
  documentType: 'CPF',
  document:     '',
  amountStr:    '',
  amountInWords:'',
  referringTo:  '',
  issuedAt:     hoje(),
}

export default function ReciboForm() {
  const { user }  = useAuth()
  if (!hasPerm(user, PERMS.GERENCIAR_RECIBOS)) return <Navigate to="/" replace />

  const { id }    = useParams()
  const navigate  = useNavigate()
  const isEditing = Boolean(id)

  const [form,      setForm]      = useState(vazio)
  const [empresa,   setEmpresa]   = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [salvando,  setSalvando]  = useState(false)
  const [erros,     setErros]     = useState({})
  const [erro,      setErro]      = useState(null)

  useEffect(() => {
    document.title = (isEditing ? 'Editar Recibo' : 'Novo Recibo') + ' | Fluvimar'
  }, [isEditing])

  useEffect(() => {
    api.get('/api/company-settings').then(res => setEmpresa(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEditing) return
    setLoading(true)
    api.get(`/api/receipts/${id}`)
      .then(res => {
        const r = res.data
        setForm({
          emitterName:   r.emitterName,
          documentType:  r.documentType,
          document:      r.document,
          amountStr:     r.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 }),
          amountInWords: r.amountInWords,
          referringTo:   r.referringTo,
          issuedAt:      r.issuedAt.slice(0, 10),
        })
      })
      .catch(() => setErro('Erro ao carregar recibo.'))
      .finally(() => setLoading(false))
  }, [id, isEditing])

  const atualizarExtenso = useCallback((amountStr) => {
    const v = parseMoeda(amountStr)
    setForm(prev => ({ ...prev, amountInWords: v > 0 ? valorPorExtenso(v) : '' }))
  }, [])

  function handleDocInput(e) {
    const raw   = e.target.value.replace(/\D/g, '')
    const tipo  = detectarTipoDoc(raw)
    const mask  = formatarCpfCnpj(raw, tipo)
    setForm(prev => ({ ...prev, document: mask, documentType: tipo }))
  }

  function handleMoedaInput(e) {
    const raw    = e.target.value.replace(/\D/g, '')
    const masked = mascaraMoeda(raw)
    setForm(prev => ({ ...prev, amountStr: masked }))
    atualizarExtenso(masked)
  }

  function validar() {
    const e = {}
    if (!form.emitterName.trim())  e.emitterName  = 'Campo obrigatório.'
    if (!form.document.trim())     e.document     = 'Campo obrigatório.'
    else if (!validarDocumento(form.document, form.documentType))
      e.document = `${form.documentType} inválido.`
    if (!parseMoeda(form.amountStr)) e.amountStr    = 'Informe um valor maior que zero.'
    if (!form.referringTo.trim())  e.referringTo  = 'Campo obrigatório.'
    if (!form.issuedAt)            e.issuedAt     = 'Campo obrigatório.'
    setErros(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validar()) return
    setSalvando(true)
    const payload = {
      emitterName:   form.emitterName.trim(),
      documentType:  form.documentType,
      document:      form.document.trim(),
      amount:        parseMoeda(form.amountStr),
      amountInWords: form.amountInWords.trim(),
      referringTo:   form.referringTo.trim(),
      issuedAt:      new Date(form.issuedAt).toISOString(),
    }
    try {
      if (isEditing) {
        await api.put(`/api/receipts/${id}`, payload)
        navigate(`/recibos/${id}`)
      } else {
        const res = await api.post('/api/receipts', payload)
        navigate(`/recibos/${res.data.id}`)
      }
    } catch (err) {
      const msg = err.response?.data?.message ?? err.response?.data?.title ?? 'Erro ao salvar recibo.'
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
        {/* Cabeçalho da empresa */}
        {empresa && empresa.companyName && (
          <div className={styles.empresaHeader}>
            <strong>{empresa.companyName}</strong>
            {empresa.address && (
              <span>
                {empresa.address}{empresa.number ? `, ${empresa.number}` : ''} — {empresa.neighborhood}, {empresa.city}/{empresa.state}
                {empresa.cep ? ` — CEP: ${empresa.cep}` : ''}
              </span>
            )}
          </div>
        )}

        <h1 className={styles.titulo}>{isEditing ? 'Editar Recibo' : 'Novo Recibo'}</h1>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.grid}>

            {/* Data de emissão */}
            <div className={styles.field}>
              <label className={styles.label}>Data de Emissão *</label>
              <input
                type="date"
                className={`${styles.input} ${erros.issuedAt ? styles.inputError : ''}`}
                value={form.issuedAt}
                onChange={e => setForm(prev => ({ ...prev, issuedAt: e.target.value }))}
              />
              {erros.issuedAt && <span className={styles.erro}>{erros.issuedAt}</span>}
            </div>

            {/* Emitente */}
            <div className={`${styles.field} ${styles.fieldWide}`}>
              <label className={styles.label}>Nome do Emitente *</label>
              <input
                type="text"
                className={`${styles.input} ${erros.emitterName ? styles.inputError : ''}`}
                value={form.emitterName}
                onChange={e => setForm(prev => ({ ...prev, emitterName: e.target.value }))}
                placeholder="Nome completo ou razão social"
                maxLength={200}
              />
              {erros.emitterName && <span className={styles.erro}>{erros.emitterName}</span>}
            </div>

            {/* CPF / CNPJ */}
            <div className={styles.field}>
              <label className={styles.label}>CPF / CNPJ *</label>
              <input
                type="text"
                className={`${styles.input} ${erros.document ? styles.inputError : ''}`}
                value={form.document}
                onChange={handleDocInput}
                placeholder="000.000.000-00"
                inputMode="numeric"
              />
              {form.document && (
                <span className={styles.docTipo}>{form.documentType}</span>
              )}
              {erros.document && <span className={styles.erro}>{erros.document}</span>}
            </div>

            {/* Valor */}
            <div className={styles.field}>
              <label className={styles.label}>Valor (R$) *</label>
              <input
                type="text"
                className={`${styles.input} ${styles.inputMoeda} ${erros.amountStr ? styles.inputError : ''}`}
                value={form.amountStr}
                onChange={handleMoedaInput}
                placeholder="0,00"
                inputMode="numeric"
              />
              {erros.amountStr && <span className={styles.erro}>{erros.amountStr}</span>}
            </div>

            {/* Valor por extenso */}
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label}>Valor por Extenso</label>
              <input
                type="text"
                className={styles.input}
                value={form.amountInWords}
                onChange={e => setForm(prev => ({ ...prev, amountInWords: e.target.value }))}
                placeholder="Preenchido automaticamente"
                maxLength={500}
              />
            </div>

            {/* Referente a */}
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label}>Referente a *</label>
              <textarea
                className={`${styles.textarea} ${erros.referringTo ? styles.inputError : ''}`}
                value={form.referringTo}
                onChange={e => setForm(prev => ({ ...prev, referringTo: e.target.value }))}
                rows={3}
                maxLength={500}
                placeholder="Descreva o serviço, produto ou motivo do pagamento"
              />
              {erros.referringTo && <span className={styles.erro}>{erros.referringTo}</span>}
            </div>

          </div>

          <div className={styles.actions}>
            <Button
              variant="secondary"
              onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" loading={salvando}>
              {isEditing ? 'Salvar Alterações' : 'Criar Recibo'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
