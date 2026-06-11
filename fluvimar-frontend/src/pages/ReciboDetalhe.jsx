import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link, Navigate } from 'react-router-dom'
import api from '../api/api'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { formatarMoedaBR } from '../utils/recibos'
import styles from './ReciboDetalhe.module.css'

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function dataBR(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR')
}

async function carregarLogoBase64() {
  try {
    const res  = await fetch('/fluvimar_frase.png')
    const blob = await res.blob()
    return new Promise(resolve => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.readAsDataURL(blob)
    })
  } catch { return null }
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

  useEffect(() => { document.title = 'Recibo | Fluvimar' }, [])

  useEffect(() => {
    Promise.all([
      api.get(`/api/receipts/${id}`),
      api.get('/api/company-settings'),
    ])
      .then(([rRes, eRes]) => { setRecibo(rRes.data); setEmpresa(eRes.data) })
      .catch(() => alert('Erro ao carregar recibo.'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleExcluir() {
    if (!window.confirm('Excluir este recibo? Esta ação não pode ser desfeita.')) return
    setExcluindo(true)
    try {
      await api.delete(`/api/receipts/${id}`)
      navigate('/recibos')
    } catch {
      alert('Erro ao excluir recibo.')
      setExcluindo(false)
    }
  }

  async function imprimirRecibo() {
    if (!recibo || imprimindo) return
    setImprimindo(true)

    const logoBase64 = await carregarLogoBase64()
    const e   = empresa ?? {}
    const num = String(recibo.receiptNumber).padStart(4, '0')

    const endLinha = [
      e.address && (e.number ? `${esc(e.address)}, ${esc(e.number)}` : esc(e.address)),
      e.neighborhood && esc(e.neighborhood),
    ].filter(Boolean).join(' — ')

    const logoTag = logoBase64
      ? `<img src="${logoBase64}" class="logo" alt="Fluvimar">`
      : `<span class="logo-fallback">FLUVIMAR</span>`

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Recibo Nº ${num}</title>
<style>
  *, *::before, *::after {
    box-sizing: border-box;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  @page { size: 175mm 220mm; margin: 9mm 13mm; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11.5px;
    color: #111;
    margin: 0;
    background: #fff;
    text-transform: uppercase;
  }

  .recibo { border: 1.5px solid #222; }

  /* Cabeçalho: logo + título + nº */
  .cab {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 13px 6px;
    border-bottom: 1px solid #222;
  }
  .cab-esq { display: flex; flex-direction: column; gap: 1px; }
  .logo { height: 26px; }
  .logo-fallback { font-size: 17px; font-weight: 900; color: #1a4a8a; letter-spacing: 2px; }
  .cnpj-empresa { font-size: 8px; color: #666; margin-top: 1px; }
  .cab-dir { text-align: right; }
  .rec-titulo { font-size: 16px; font-weight: 700; letter-spacing: 3px; color: #111; display: block; }
  .rec-num    { font-size: 11.5px; font-weight: 700; display: block; }
  .rec-data   { font-size: 9px; color: #555; display: block; }

  /* Campos */
  .corpo   { padding: 7px 13px 6px; }
  .emitente { padding: 6px 13px 5px; }
  .campo   { display: flex; align-items: baseline; gap: 5px; margin-bottom: 6px; }
  .lbl     { font-weight: 700; white-space: nowrap; min-width: 118px; font-size: 10.5px; flex-shrink: 0; }
  .val     { flex: 1; border-bottom: 1px solid #555; padding-bottom: 1px; font-size: 11.5px; min-height: 1em; }
  .inline  { display: flex; align-items: baseline; gap: 4px; margin-left: 8px; flex-shrink: 0; }
  .lbl-sm  { font-weight: 700; font-size: 10.5px; white-space: nowrap; }
  .val-sm  { border-bottom: 1px solid #555; padding-bottom: 1px; font-size: 11.5px; }

  /* Separador */
  .sep { border: none; border-top: 1px dashed #666; margin: 6px 0 0; }

  /* Rodapé */
  .rodape {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 8px 13px 10px;
    border-top: 1px solid #e0e0e0;
    margin-top: 5px;
  }
  .rod-data { font-size: 11px; }
  .ass      { text-align: center; }
  .ass-linha { width: 170px; border-top: 1px solid #333; margin-bottom: 3px; }
  .ass-label { font-size: 9.5px; color: #555; }
</style>
</head>
<body>
<div class="recibo">

  <!-- Cabeçalho -->
  <div class="cab">
    <div class="cab-esq">
      ${logoTag}
      ${e.cnpj ? `<span class="cnpj-empresa">CNPJ: ${esc(e.cnpj)}</span>` : ''}
    </div>
    <div class="cab-dir">
      <span class="rec-titulo">R E C I B O</span>
      <span class="rec-num">Nº ${num}</span>
      <span class="rec-data">${dataBR(recibo.issuedAt)}</span>
    </div>
  </div>

  <!-- Campos principais -->
  <div class="corpo">
    <div class="campo">
      <span class="lbl">Recebi(emos) de:</span>
      <span class="val">${esc(e.companyName || '')}</span>
    </div>
    <div class="campo">
      <span class="lbl">Endereço:</span>
      <span class="val">${endLinha}</span>
      <div class="inline">
        <span class="lbl-sm">Cep:</span>
        <span class="val-sm" style="min-width:62px">${esc(e.cep || '')}</span>
      </div>
    </div>
    <div class="campo">
      <span class="lbl">Cidade:</span>
      <span class="val">${esc(e.city || '')}</span>
      <div class="inline">
        <span class="lbl-sm">UF:</span>
        <span class="val-sm" style="min-width:20px">${esc(e.state || '')}</span>
      </div>
    </div>
    <div class="campo">
      <span class="lbl">Valor:</span>
      <span class="val"><strong>R$&nbsp;${esc(formatarMoedaBR(recibo.amount))}</strong></span>
    </div>
    <div class="campo">
      <span class="lbl">A Importância de:</span>
      <span class="val" style="font-style:italic">${esc(recibo.amountInWords)}</span>
    </div>
    <div class="campo">
      <span class="lbl">Referente a:</span>
      <span class="val">${esc(recibo.referringTo)}</span>
    </div>
  </div>

  <!-- Separador -->
  <hr class="sep">

  <!-- Emitente -->
  <div class="emitente">
    <div class="campo">
      <span class="lbl">Emitente:</span>
      <span class="val"><strong>${esc(recibo.emitterName)}</strong></span>
    </div>
    <div class="campo">
      <span class="lbl">CNPJ/CPF:</span>
      <span class="val">${esc(recibo.document)}</span>
    </div>
  </div>

  <!-- Rodapé -->
  <div class="rodape">
    <span class="rod-data">Data: ${dataBR(recibo.issuedAt)}</span>
    <div class="ass">
      <div class="ass-linha"></div>
      <div class="ass-label">Assinatura do Emitente</div>
    </div>
  </div>

</div>
</body>
</html>`

    const win = window.open('', '_blank', 'width=680,height=600')
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => {
      win.print()
      api.post(`/api/receipts/${id}/print`).catch(() => {})
      setImprimindo(false)
    }, 450)
  }

  if (loading) return <div className={styles.page}><p>Carregando...</p></div>
  if (!recibo) return <div className={styles.page}><p>Recibo não encontrado.</p></div>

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
          <Link to="/recibos" className={styles.voltarLink}>← Recibos</Link>
          <h1 className={styles.titulo}>Recibo Nº {numFmt}</h1>
        </div>
        <div className={styles.topActions}>
          <button onClick={imprimirRecibo} disabled={imprimindo} className={styles.btnImprimir}>
            {imprimindo ? 'Preparando...' : 'Imprimir'}
          </button>
          {podeEditar && (
            <Link to={`/recibos/${id}/editar`} className={styles.btnEditar}>Editar</Link>
          )}
          {podeExcluir && (
            <button onClick={handleExcluir} disabled={excluindo} className={styles.btnExcluir}>
              {excluindo ? 'Excluindo...' : 'Excluir'}
            </button>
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

    </div>
  )
}
