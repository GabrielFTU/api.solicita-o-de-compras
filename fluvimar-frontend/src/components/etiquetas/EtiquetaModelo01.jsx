import styles from './EtiquetaModelo01.module.css'

export default function EtiquetaModelo01({ nome, cor, tamanho, sku, barcodeDataUrl }) {
  return (
    <div className={styles.etq}>
      <div className={styles.linhaNome}>
        <span className={styles.lbl}>Nome: </span>
        <span className={styles.valNome}>{nome}</span>
      </div>

      <div className={styles.linhaCorTam}>
        <div className={styles.campoInline}><span className={styles.lbl}>Cor:</span><span className={styles.valSm}>{cor || '—'}</span></div>
        <div className={styles.campoInline}><span className={styles.lbl}>Tamanho:</span><span className={styles.valSm}>{tamanho || '—'}</span></div>
      </div>

      <div className={styles.linhaSku}>
        <div className={styles.skuCol}>
          <div className={styles.campoInline}><span className={styles.lbl}>SKU:</span><span className={styles.valSku}>{sku}</span></div>
          <div className={styles.marca}>
            <img src="/fluvimar_frase.png" alt="Fluvimar" className={styles.logo} onError={e => { e.currentTarget.style.display = 'none' }} />
            <span className={styles.site}>fluvimar.com.br</span>
          </div>
        </div>
        <div className={styles.barcodeCol}>
          {barcodeDataUrl && <img src={barcodeDataUrl} alt="Código de barras" />}
          <span className={styles.barcodeNum}>{sku}</span>
        </div>
      </div>
    </div>
  )
}
