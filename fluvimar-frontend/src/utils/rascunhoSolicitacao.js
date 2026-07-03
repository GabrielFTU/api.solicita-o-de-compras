// Rascunho de "Nova Solicitação" salvo localmente enquanto o usuário preenche o formulário.
// Compartilhado entre SolicitacaoList (banner de aviso) e SolicitacaoForm (autosave/restauração).
export const DRAFT_KEY = 'fluvimar_solicitacao_draft'
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000 // expira 24h após o último salvamento

export function lerRascunho() {
  const raw = localStorage.getItem(DRAFT_KEY)
  if (!raw) return null
  try {
    const draft = JSON.parse(raw)
    if (Date.now() - draft.savedAt > DRAFT_TTL_MS) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    const temConteudo = draft.almoxarifadoId || (draft.fornecedor || '').trim() || (draft.items?.length > 0)
    if (!temConteudo) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return draft
  } catch {
    localStorage.removeItem(DRAFT_KEY)
    return null
  }
}

export function salvarRascunho({ almoxarifadoId, fornecedor, items }) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify({ almoxarifadoId, fornecedor, items, savedAt: Date.now() }))
}

export function descartarRascunho() {
  localStorage.removeItem(DRAFT_KEY)
}
