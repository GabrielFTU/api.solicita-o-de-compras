import api from '../api/api'

// ── Extenso ─────────────────────────────────────────────────────────────────

const UNIDADES = [
  '', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove',
  'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze',
  'dezesseis', 'dezessete', 'dezoito', 'dezenove',
]
const DEZENAS = [
  '', '', 'vinte', 'trinta', 'quarenta',
  'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa',
]
const CENTENAS = [
  '', 'cento', 'duzentos', 'trezentos', 'quatrocentos',
  'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos',
]

function grupo(n) {
  if (n === 0) return ''
  if (n === 100) return 'cem'
  let r = ''
  if (n >= 100) {
    r += CENTENAS[Math.floor(n / 100)]
    n %= 100
    if (n > 0) r += ' e '
  }
  if (n >= 20) {
    r += DEZENAS[Math.floor(n / 10)]
    if (n % 10 > 0) r += ' e ' + UNIDADES[n % 10]
  } else if (n > 0) {
    r += UNIDADES[n]
  }
  return r
}

function inteiroExtenso(n) {
  if (n === 0) return ''
  if (n < 1000) return grupo(n)
  if (n < 1_000_000) {
    const mil  = Math.floor(n / 1000)
    const rest = n % 1000
    let s = mil === 1 ? 'mil' : grupo(mil) + ' mil'
    if (rest > 0) s += (rest < 100 ? ' e ' : ' ') + grupo(rest)
    return s
  }
  const milh = Math.floor(n / 1_000_000)
  const rest = n % 1_000_000
  let s = grupo(milh) + (milh === 1 ? ' milhão' : ' milhões')
  if (rest >= 1000) {
    const mil = Math.floor(rest / 1000)
    const r2  = rest % 1000
    s += ' e ' + (mil === 1 ? 'mil' : grupo(mil) + ' mil')
    if (r2 > 0) s += (r2 < 100 ? ' e ' : ' ') + grupo(r2)
  } else if (rest > 0) {
    s += ' e ' + grupo(rest)
  }
  return s
}

export function valorPorExtenso(valor) {
  const v = parseFloat(String(valor).replace(',', '.'))
  if (isNaN(v) || v < 0) return ''
  if (v === 0) return 'zero reais'

  const inteiro = Math.floor(v)
  const cents   = Math.round((v - inteiro) * 100)

  const parteInt  = inteiroExtenso(inteiro)
  const parteCent = grupo(cents)

  const sufReal  = inteiro === 1 ? 'real' : 'reais'
  const sufCents = cents === 1 ? 'centavo' : 'centavos'

  if (inteiro > 0 && cents > 0)
    return `${parteInt} ${sufReal} e ${parteCent} ${sufCents}`
  if (inteiro > 0)
    return `${parteInt} ${sufReal}`
  return `${parteCent} ${sufCents}`
}

// ── CPF / CNPJ ───────────────────────────────────────────────────────────────

export function detectarTipoDoc(digits) {
  return digits.length <= 11 ? 'CPF' : 'CNPJ'
}

export function formatarCpfCnpj(raw, tipo) {
  const d = raw.replace(/\D/g, '')
  if (tipo === 'CPF') {
    return d
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }
  return d
    .slice(0, 14)
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

export function validarCpf(cpf) {
  const n = cpf.replace(/\D/g, '')
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false
  let soma = 0
  for (let i = 0; i < 9; i++) soma += +n[i] * (10 - i)
  let r = (soma * 10) % 11
  if (r >= 10) r = 0
  if (r !== +n[9]) return false
  soma = 0
  for (let i = 0; i < 10; i++) soma += +n[i] * (11 - i)
  r = (soma * 10) % 11
  if (r >= 10) r = 0
  return r === +n[10]
}

export function validarCnpj(cnpj) {
  const n = cnpj.replace(/\D/g, '')
  if (n.length !== 14 || /^(\d)\1+$/.test(n)) return false
  const peso = (str, pesos) => {
    let soma = 0
    for (let i = 0; i < pesos.length; i++) soma += +str[i] * pesos[i]
    const r = soma % 11
    return r < 2 ? 0 : 11 - r
  }
  return (
    peso(n, [5,4,3,2,9,8,7,6,5,4,3,2]) === +n[12] &&
    peso(n, [6,5,4,3,2,9,8,7,6,5,4,3,2]) === +n[13]
  )
}

export function validarDocumento(doc, tipo) {
  return tipo === 'CPF' ? validarCpf(doc) : validarCnpj(doc)
}

// ── Moeda ────────────────────────────────────────────────────────────────────

export function formatarMoedaBR(valor) {
  const num = parseFloat(String(valor).replace(',', '.'))
  if (isNaN(num)) return ''
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function parseMoeda(str) {
  return parseFloat(String(str).replace(/\./g, '').replace(',', '.')) || 0
}

export function mascaraMoeda(raw) {
  const digits = String(raw).replace(/\D/g, '').replace(/^0+/, '') || '0'
  const num = parseInt(digits, 10) / 100
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// ── Impressão ────────────────────────────────────────────────────────────────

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

export async function imprimirRecibo(recibo, empresa) {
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
  await new Promise(resolve => setTimeout(resolve, 450))
  win.print()
  api.post(`/api/receipts/${recibo.id}/print`).catch(() => {})
}
