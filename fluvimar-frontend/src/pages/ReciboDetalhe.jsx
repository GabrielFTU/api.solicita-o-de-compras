import { useEffect, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { formatarMoedaBR, imprimirRecibo } from '../utils/recibos'
import Button from '../components/Button'
import ConfirmModal from '../components/ConfirmModal'
import Toast from '../components/Toast'
import styles from './ReciboDetalhe.module.css'

function dataBR(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR')
}

export default function ReciboDetalhe() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  if (!hasPerm(user, PERMS.GERENCIAR_RECIBOS)) return <Navigate to="/" replace />

  const podeEditar  = hasPerm(user, PERMS.GERENCIAR_RECIBOS)
  const podeExcluir = podeEditar

  const [recibo,     setRecibo]     = useState(null)
  const [empresa,    setEmpresa]    = useState(null)
  const [loading,    setLoading]    = useState(true)
  const [excluindo,  setExcluindo]  = useState(false)
  const [imprimindo, setImprimindo] = useState(false)
  const [excluirConf,setExcluirConf]= useState(false)
  const [erro,       setErro]       = useState(null)

  useEffect(() => { document.title = 'Recibo | Fluvimar' }, [])

  useEffect(() => {
    Promise.all([
      api.get(`/api/receipts/${id}`),
      api.get('/api/company-settings'),
    ])
      .then(([rRes, eRes]) => { setRecibo(rRes.data); setEmpresa(eRes.data) })
      .catch(() => setErro('Erro ao carregar recibo.'))
      .finally(() => setLoading(false))
  }, [id])

  async function confirmarExcluir() {
    setExcluindo(true)
    try {
      await api.delete(`/api/receipts/${id}`)
      navigate('/recibos', { state: { toast: 'Recibo excluído.' } })
    } catch {
      setErro('Erro ao excluir recibo.')
      setExcluirConf(false)
      setExcluindo(false)
    }
  }

  async function handleImprimir() {
    if (!recibo || imprimindo) return
    setImprimindo(true)
    try {
      await imprimirRecibo(recibo, empresa)
    } finally {
      setImprimindo(false)
    }
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>
  if (!recibo) return <div className={styles.page}><p>{erro || 'Recibo não encontrado.'}</p></div>

  const numFmt   = String(recibo.receiptNumber).padStart(4, '0')
  const e        = empresa ?? {}
  const endLinha = [
    e.address && (e.number ? `${e.address}, ${e.number}` : e.address),
    e.neighborhood,
  ].filter(Boolean).join(' — ')

  return (
    <div className={styles.page}>

      {/* Barra de ações */}
      <div className={styles.topBar}>
        <div className={styles.topLeft}>
          <Button variant="link" to="/recibos">← Recibos</Button>
          <h1 className={styles.titulo}>Recibo Nº {numFmt}</h1>
        </div>
        <div className={styles.topActions}>
          <Button variant="secondary" onClick={handleImprimir} loading={imprimindo}>Imprimir</Button>
          {podeEditar && (
            <Button variant="secondary" to={`/recibos/${id}/editar`}>Editar</Button>
          )}
          {podeExcluir && (
            <Button variant="danger" onClick={() => setExcluirConf(true)} loading={excluindo}>Excluir</Button>
          )}
        </div>
      </div>

      {/* Preview */}
      <div className={styles.reciboWrap}>

        {/* Cabeçalho: logo + RECIBO + nº */}
        <div className={styles.cab}>
          <div className={styles.cabEsq}>
            <img src="/fluvimar_frase.png" alt="Fluvimar" className={styles.logo} />
            {e.cnpj && <span className={styles.cnpjEmpresa}>CNPJ: {e.cnpj}</span>}
          </div>
          <div className={styles.cabDir}>
            <span className={styles.recTitulo}>R E C I B O</span>
            <span className={styles.recNum}>Nº {numFmt}</span>
            <span className={styles.recData}>{dataBR(recibo.issuedAt)}</span>
          </div>
        </div>

        {/* Campos */}
        <div className={styles.corpo}>
          <div className={styles.campo}>
            <span className={styles.lbl}>Recebi(emos) de:</span>
            <span className={styles.val}>{e.companyName || ''}</span>
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>Endereço:</span>
            <span className={styles.val}>{endLinha}</span>
            {e.cep && <span className={styles.inline}><b>Cep:</b> {e.cep}</span>}
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>Cidade:</span>
            <span className={styles.val}>{e.city || ''}</span>
            {e.state && <span className={styles.inline}><b>UF:</b> {e.state}</span>}
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>Valor:</span>
            <span className={`${styles.val} ${styles.bold}`}>R$ {formatarMoedaBR(recibo.amount)}</span>
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>A Importância de:</span>
            <span className={`${styles.val} ${styles.italic}`}>{recibo.amountInWords}</span>
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>Referente a:</span>
            <span className={styles.val}>{recibo.referringTo}</span>
          </div>
        </div>

        {/* Separador */}
        <hr className={styles.sep} />

        {/* Emitente */}
        <div className={styles.emitente}>
          <div className={styles.campo}>
            <span className={styles.lbl}>Emitente:</span>
            <span className={`${styles.val} ${styles.bold}`}>{recibo.emitterName}</span>
          </div>
          <div className={styles.campo}>
            <span className={styles.lbl}>CNPJ/CPF:</span>
            <span className={styles.val}>{recibo.document}</span>
          </div>
        </div>

        {/* Rodapé */}
        <div className={styles.rodape}>
          <span className={styles.rodapeData}>Data: {dataBR(recibo.issuedAt)}</span>
          <div className={styles.assBloco}>
            <div className={styles.assLinha} />
            <span className={styles.assLabel}>Assinatura do Emitente</span>
          </div>
        </div>

      </div>

      {/* Meta */}
      <div className={styles.metaRow}>
        <span>Emitido por: <b>{recibo.issuedByName}</b></span>
        <span>Cadastrado em: {dataBR(recibo.createdAt)}</span>
      </div>

      <ConfirmModal
        open={excluirConf}
        title="Excluir recibo?"
        message="Excluir este recibo? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        danger
        loading={excluindo}
        onConfirm={confirmarExcluir}
        onCancel={() => setExcluirConf(false)}
      />

      <Toast message={erro} tone="error" onClose={() => setErro(null)} />

    </div>
  )
}
