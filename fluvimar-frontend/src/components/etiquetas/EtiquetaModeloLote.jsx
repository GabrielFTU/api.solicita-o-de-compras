import styles from './EtiquetaModeloLote.module.css'

export default function EtiquetaModeloLote({
  nome, fornecedor, sku, nfe, cor, tamanho, nLote, unidadeMedida, qtdLote, localizacao, emissaoLote,
  barcodeDataUrl,
}) {
  return (
    <div className={styles.etq}>
      <div className={styles.linhaNome}>
        <span className={styles.lbl}>Nome: </span>{nome}
      </div>

      <div className={styles.linhaTopo}>
        <div className={styles.campo}><span className={styles.lbl}>Fornecedor:</span><span className={styles.val}>{fornecedor || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>SKU:</span><span className={styles.val}>{sku}</span></div>
      </div>

      <div className={styles.grid}>
        <div className={styles.campo}><span className={styles.lbl}>NF-e:</span><span className={styles.val}>{nfe || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Tamanho:</span><span className={styles.val}>{tamanho || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Cor:</span><span className={styles.val}>{cor || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Unidade de Medida:</span><span className={styles.val}>{unidadeMedida || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>N. Lote:</span><span className={styles.val}>{nLote || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Localização:</span><span className={styles.val}>{localizacao || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Qtd. do Lote:</span><span className={styles.val}>{qtdLote || '—'}</span></div>
        <div className={styles.campo}><span className={styles.lbl}>Emissão do Lote:</span><span className={styles.val}>{emissaoLote || '—'}</span></div>
      </div>

      <div className={styles.linhaBarcode}>
        <div className={styles.barcodeCol}>
          {barcodeDataUrl && <img src={barcodeDataUrl} alt="Código de barras" />}
          <span className={styles.barcodeNum}>{sku}</span>
        </div>
        <div className={styles.marca}>
          <img src="/fluvimar_frase.png" alt="Fluvimar" className={styles.logo} onError={e => { e.currentTarget.style.display = 'none' }} />
          <span className={styles.site}>fluvimar.com.br</span>
        </div>
      </div>
    </div>
  )
}
