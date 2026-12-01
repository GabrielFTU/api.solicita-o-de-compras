import styles from './MarcadorVisto.module.css'

export const TEXTO_NAO_ABERTA = 'Ninguém abriu ainda'

export default function MarcadorVisto({ naoAberta, posicao = 'canto' }) {
  if (!naoAberta) return null
  return (
    <span className={`${styles.marcador} ${styles[posicao]}`} title={TEXTO_NAO_ABERTA}>
      <span className="sr-only">{TEXTO_NAO_ABERTA}.</span>
    </span>
  )
}

export function PontoLegenda() {
  return <span className={styles.ponto} aria-hidden="true" />
}
