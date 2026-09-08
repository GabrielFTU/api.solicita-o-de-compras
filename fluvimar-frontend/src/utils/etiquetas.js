import JsBarcode from 'jsbarcode'

export function gerarBarcodeDataUrl(sku) {
  const canvas = document.createElement('canvas')
  JsBarcode(canvas, sku, {
    format: 'CODE128',
    displayValue: false,
    margin: 10,
    height: 50,
    width: 3.2,
  })
  return canvas.toDataURL('image/png')
}
