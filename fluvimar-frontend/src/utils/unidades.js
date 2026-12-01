export const UNIDADES = [
  { value: 'UN',  hint: 'Unidade' },
  { value: 'CX',  hint: 'Caixa' },
  { value: 'KG',  hint: 'Quilograma' },
  { value: 'G',   hint: 'Grama' },
  { value: 'L',   hint: 'Litro' },
  { value: 'ML',  hint: 'Mililitro' },
  { value: 'M',   hint: 'Metro' },
  { value: 'CM',  hint: 'Centímetro' },
  { value: 'M2',  hint: 'Metro quadrado' },
  { value: 'M3',  hint: 'Metro cúbico' },
  { value: 'PC',  hint: 'Peça' },
  { value: 'PR',  hint: 'Par' },
  { value: 'DZ',  hint: 'Dúzia' },
  { value: 'PCT', hint: 'Pacote' },
  { value: 'RL',  hint: 'Rolo' },
  { value: 'GL',  hint: 'Galão' },
  { value: 'SC',  hint: 'Saco' },
  { value: 'TN',  hint: 'Tonelada' },
].map(u => ({ ...u, label: u.value }))

export const formatarQtd = q => {
  const n = parseFloat(q)
  return Number.isNaN(n) ? String(q ?? '') : n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
}
