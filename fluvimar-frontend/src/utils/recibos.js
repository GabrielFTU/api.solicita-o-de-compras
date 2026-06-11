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
