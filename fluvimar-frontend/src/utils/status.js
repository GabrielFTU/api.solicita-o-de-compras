export const STATUS_LABEL = {
  Solicitado:          'Solicitado',
  EmCotacao:           'Em cotação',
  AguardandoEntrega:   'Aguardando entrega',
  EntregueOk:          'Entregue OK',
  EntregueParcia:      'Entregue parcial',
  EntregueNaoConforme: 'Não conforme',
  TotalmenteAtendido:  'Atendido',
  Recusado:            'Recusado',
}

export const STATUS_TONE = {
  Solicitado:          'info',
  EmCotacao:           'warning',
  AguardandoEntrega:   'violet',
  EntregueOk:          'success',
  EntregueParcia:      'orange',
  EntregueNaoConforme: 'danger',
  TotalmenteAtendido:  'success',
  Recusado:            'danger',
}

export const EM_ABERTO = ['Solicitado', 'EmCotacao', 'AguardandoEntrega']

export const ETAPAS = [
  { id: 'solicitado', label: 'Solicitado',         status: ['Solicitado'] },
  { id: 'cotacao',    label: 'Em cotação',         status: ['EmCotacao'] },
  { id: 'entrega',    label: 'Aguardando entrega', status: ['AguardandoEntrega'] },
  { id: 'recebido',   label: 'Recebido',           status: ['EntregueOk', 'EntregueParcia', 'EntregueNaoConforme'] },
  { id: 'atendido',   label: 'Atendido',           status: ['TotalmenteAtendido'] },
]

export const statusLabel = st => STATUS_LABEL[st] ?? st
export const statusTone  = st => STATUS_TONE[st] ?? 'neutral'
