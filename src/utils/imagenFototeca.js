/**
 * Preparación de una foto antes de subirla a la Fototeca: aplica la orientación EXIF (el servidor quita los
 * metadatos y con ellos la etiqueta de orientación), reduce el lado mayor a 2048 px y recodifica con `canvas`
 * (WebP 0,85; JPEG 0,85 si el navegador no exporta WebP). Recodificar ya descarta EXIF/GPS y achica el archivo; el
 * servidor igual limpia siempre, sin confiar en esto.
 */

export const LADO_MAXIMO = 2048
const CALIDAD = 0.85

/** Función pura: tamaño de destino con el lado mayor en `maximo`, sin agrandar y sin llegar a 0. */
export function dimensionesDestino(ancho, alto, maximo = LADO_MAXIMO) {
  const mayor = Math.max(ancho, alto)
  if (mayor <= maximo) return { ancho, alto }
  const factor = maximo / mayor
  return { ancho: Math.max(1, Math.round(ancho * factor)), alto: Math.max(1, Math.round(alto * factor)) }
}

const aBlob = (canvas, tipo) => new Promise((resolve) => canvas.toBlob(resolve, tipo, CALIDAD))
const sinExtension = (nombre) => nombre.replace(/\.[^./\\]+$/, '') || 'foto'

/**
 * Devuelve un `File` reducido y sin metadatos, o el archivo original si el navegador no puede prepararlo
 * (sin `createImageBitmap`, imagen que no decodifica, canvas sin contexto).
 */
export async function prepararFoto(archivo) {
  if (typeof createImageBitmap !== 'function') return archivo
  let bitmap
  try {
    bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
    const { ancho, alto } = dimensionesDestino(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const contexto = canvas.getContext('2d')
    if (!contexto) return archivo
    contexto.drawImage(bitmap, 0, 0, ancho, alto)
    let blob = await aBlob(canvas, 'image/webp')
    let extension = 'webp'
    if (!blob || blob.type !== 'image/webp') {
      blob = await aBlob(canvas, 'image/jpeg')
      extension = 'jpg'
    }
    if (!blob) return archivo
    return new File([blob], `${sinExtension(archivo.name)}.${extension}`, { type: blob.type })
  } catch {
    return archivo
  } finally {
    bitmap?.close?.()
  }
}
