export const PERMS = {
  CRIAR_SOLIC:            'criar_solicitacao',
  EXCLUIR_SOLIC:          'excluir_solicitacao',
  ALTERAR_STATUS:         'alterar_status',
  EDITAR_COMPRAS:         'editar_compras',
  EDITAR_SOLIC_TERCEIROS: 'editar_solicitacao_terceiros',
  GERENCIAR_USR:          'gerenciar_usuarios',
  GERENCIAR_RECIBOS:      'gerenciar_recibos',
}

export const PERM_LIST = [
  { key: 'criar_solicitacao',            label: 'Criar solicitações de compra' },
  { key: 'excluir_solicitacao',          label: 'Excluir solicitações em fase inicial' },
  { key: 'alterar_status',               label: 'Alterar status e avançar fases' },
  { key: 'editar_compras',               label: 'Editar dados de compra (fornecedor, nº pedido)' },
  { key: 'editar_solicitacao_terceiros', label: 'Editar solicitações criadas por outros usuários' },
  { key: 'gerenciar_usuarios',           label: 'Gerenciar usuários e funções' },
  { key: 'gerenciar_recibos',            label: 'Criar, editar e excluir recibos' },
]

export function hasPerm(user, perm) {
  if (!user) return false
  if (user.role === 'Admin') return true
  if (Array.isArray(user.permissions) && user.permissions.length > 0)
    return user.permissions.includes(perm)
  return false
}
