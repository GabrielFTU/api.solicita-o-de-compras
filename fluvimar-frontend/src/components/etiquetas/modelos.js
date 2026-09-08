import EtiquetaModelo01 from './EtiquetaModelo01'
import EtiquetaModeloLote from './EtiquetaModeloLote'

export const MODELOS = [
  { id: 'modelo01', nome: 'Modelo 01 (Pequena)', larguraMm: 100, alturaMm: 25,  rotacionar: false, Preview: EtiquetaModelo01 },
  // A etiqueta física de Lote alimenta na impressora em pé (10cm x 15cm), mas o
  // conteúdo é desenhado deitado (15cm x 10cm) — por isso imprime rotacionado 90°.
  { id: 'lote',     nome: 'Modelo 02 (Lote)',    larguraMm: 150, alturaMm: 100, rotacionar: true,  Preview: EtiquetaModeloLote },
]
