import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { hasPerm, PERMS } from '../utils/permissions'
import { gerarBarcodeDataUrl } from '../utils/etiquetas'
import { MODELOS } from '../components/etiquetas/modelos'
import Button from '../components/Button'
import styles from './EtiquetaProduto.module.css'

const hoje = () => new Date().toISOString().slice(0, 10)

const vazio = {
  modeloId: MODELOS[0].id,
  nome: '', cor: '', tamanho: '', sku: '',
  fornecedor: '', nfe: '', nLote: '', unidadeMedida: '', qtdLote: '', localizacao: '',
  emissaoLote: hoje(),
}

export default function EtiquetaProduto() {
  const { user } = useAuth()
  if (!hasPerm(user, PERMS.IMPRIMIR_ETIQUETA)) return <Navigate to="/" replace />

  const [form, setForm]   = useState(vazio)
  const [erros, setErros] = useState({})

  const modeloAtual = MODELOS.find(m => m.id === form.modeloId) ?? MODELOS[0]
  const Preview = modeloAtual.Preview

  // Quando rotacionado, a página física troca largura/altura em relação ao desenho da etiqueta
  // (ex: etiqueta desenhada deitada 150x100mm sai numa folha em pé de 100x150mm, girada 90°).
  const paginaLarguraMm = modeloAtual.rotacionar ? modeloAtual.alturaMm  : modeloAtual.larguraMm
  const paginaAlturaMm  = modeloAtual.rotacionar ? modeloAtual.larguraMm : modeloAtual.alturaMm

  useEffect(() => {
    document.title = 'Imprimir Etiqueta de Produto | Fluvimar'
  }, [])

  // Injeta o tamanho físico da página de impressão, já que cada modelo tem uma dimensão diferente.
  useEffect(() => {
    const style = document.createElement('style')
    style.id = 'etiqueta-page-size'
    document.head.appendChild(style)
    return () => style.remove()
  }, [])

  useEffect(() => {
    const style = document.getElementById('etiqueta-page-size')
    if (style) style.textContent = `@page { size: ${paginaLarguraMm}mm ${paginaAlturaMm}mm; margin: 0; }`
  }, [paginaLarguraMm, paginaAlturaMm])

  const barcodeDataUrl = useMemo(() => {
    if (!form.sku.trim()) return null
    try {
      return gerarBarcodeDataUrl(form.sku.trim())
    } catch {
      return null
    }
  }, [form.sku])

  function campo(key) {
    return e => setForm(prev => ({ ...prev, [key]: e.target.value }))
  }

  function validar() {
    const e = {}
    if (!form.nome.trim()) e.nome = 'Campo obrigatório.'
    if (!form.sku.trim())  e.sku  = 'Campo obrigatório.'
    setErros(e)
    return Object.keys(e).length === 0
  }

  function handleImprimir(e) {
    e.preventDefault()
    if (!validar()) return
    window.print()
  }

  const dadosEtiqueta = {
    nome:           form.nome.trim(),
    cor:            form.cor.trim(),
    tamanho:        form.tamanho.trim(),
    sku:            form.sku.trim(),
    fornecedor:     form.fornecedor.trim(),
    nfe:            form.nfe.trim(),
    nLote:          form.nLote.trim(),
    unidadeMedida:  form.unidadeMedida.trim(),
    qtdLote:        form.qtdLote.trim(),
    localizacao:    form.localizacao.trim(),
    emissaoLote:    form.emissaoLote ? new Date(`${form.emissaoLote}T00:00:00`).toLocaleDateString('pt-BR') : '',
    barcodeDataUrl,
  }

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <div className={styles.card}>
          <h1 className={styles.titulo}>Imprimir Etiqueta de Produto</h1>
          <p className={styles.subtitulo}>Informe os dados do produto para gerar a etiqueta com código de barras a partir do SKU.</p>

          <div className={styles.modeloField}>
            <label className={styles.label}>Modelo de Etiqueta</label>
            <select
              className={styles.input}
              value={form.modeloId}
              onChange={e => setForm(prev => ({ ...prev, modeloId: e.target.value }))}
            >
              {MODELOS.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </div>

          <form onSubmit={handleImprimir} noValidate>
            <div className={styles.grid}>

              <div className={`${styles.field} ${styles.fieldFull}`}>
                <label className={styles.label}>Nome *</label>
                <input
                  type="text"
                  className={`${styles.input} ${erros.nome ? styles.inputError : ''}`}
                  value={form.nome}
                  onChange={campo('nome')}
                  placeholder="Nome do produto"
                  maxLength={200}
                />
                {erros.nome && <span className={styles.erro}>{erros.nome}</span>}
              </div>

              {modeloAtual.id === 'lote' && (
                <div className={styles.field}>
                  <label className={styles.label}>Fornecedor</label>
                  <input type="text" className={styles.input} value={form.fornecedor} onChange={campo('fornecedor')} maxLength={120} />
                </div>
              )}

              <div className={styles.field}>
                <label className={styles.label}>SKU *</label>
                <input
                  type="text"
                  className={`${styles.input} ${erros.sku ? styles.inputError : ''}`}
                  value={form.sku}
                  onChange={campo('sku')}
                  placeholder="Código do produto usado no código de barras"
                  maxLength={60}
                />
                {erros.sku && <span className={styles.erro}>{erros.sku}</span>}
              </div>

              {modeloAtual.id === 'lote' && (
                <div className={styles.field}>
                  <label className={styles.label}>NF-e</label>
                  <input type="text" className={styles.input} value={form.nfe} onChange={campo('nfe')} maxLength={40} />
                </div>
              )}

              <div className={styles.field}>
                <label className={styles.label}>Cor</label>
                <input type="text" className={styles.input} value={form.cor} onChange={campo('cor')} maxLength={60} />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Tamanho</label>
                <input type="text" className={styles.input} value={form.tamanho} onChange={campo('tamanho')} maxLength={60} />
              </div>

              {modeloAtual.id === 'lote' && (
                <>
                  <div className={styles.field}>
                    <label className={styles.label}>N. Lote</label>
                    <input type="text" className={styles.input} value={form.nLote} onChange={campo('nLote')} maxLength={40} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Unidade de Medida</label>
                    <input type="text" className={styles.input} value={form.unidadeMedida} onChange={campo('unidadeMedida')} maxLength={20} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Qtd. do Lote</label>
                    <input type="text" className={styles.input} value={form.qtdLote} onChange={campo('qtdLote')} maxLength={30} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Localização</label>
                    <input type="text" className={styles.input} value={form.localizacao} onChange={campo('localizacao')} maxLength={60} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Emissão do Lote</label>
                    <input type="date" className={styles.input} value={form.emissaoLote} onChange={campo('emissaoLote')} />
                  </div>
                </>
              )}

            </div>

            <div className={styles.actions}>
              <Button variant="secondary" type="button" onClick={() => setForm(vazio)}>
                Limpar
              </Button>
              <Button variant="primary" type="submit">
                Imprimir Etiqueta
              </Button>
            </div>
          </form>
        </div>

        <div className={styles.previewPanel}>
          <span className={styles.previewLabel}>Pré-visualização</span>
          <div className={styles.previewFrame}>
            <Preview {...dadosEtiqueta} />
          </div>
        </div>
      </div>

      {createPortal(
        <div className={styles.printOnly} style={{ width: `${paginaLarguraMm}mm`, height: `${paginaAlturaMm}mm` }}>
          <div
            className={modeloAtual.rotacionar ? styles.rotado : styles.semRotacao}
            style={{ width: `${modeloAtual.larguraMm}mm`, height: `${modeloAtual.alturaMm}mm` }}
          >
            <Preview {...dadosEtiqueta} />
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
