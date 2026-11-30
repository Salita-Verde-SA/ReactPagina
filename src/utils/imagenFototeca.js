/**
 * Preparación de una foto antes de subirla a la Fototeca: aplica la orientación EXIF (el servidor quita los
 * metadatos y con ellos la etiqueta de orientación), reduce el lado mayor a 2048 px y recodifica con `canvas`
 * (WebP 0,85; JPEG 0,85 si el navegador no exporta WebP). Recodificar ya descarta EXIF/GPS y achica el archivo; el
 * servidor igual limpia siempre, sin confiar en esto.
 */

import { hayAjustesPixel, procesarPixeles } from './ajustesFoto'
import { dibujarCapas, dibujarMarco } from './capasFoto'
import { hayStickersDeImagen, precargarStickers } from './stickersFoto'
import { SALIDA, estadoInicial, filtroCss, matrizExportacion } from './edicionFoto'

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

/** WebP; si el navegador no lo exporta, JPEG. Devuelve un `File` o `null`. */
async function codificar(canvas, nombre) {
  let blob = await aBlob(canvas, 'image/webp')
  let extension = 'webp'
  if (!blob || blob.type !== 'image/webp') {
    blob = await aBlob(canvas, 'image/jpeg')
    extension = 'jpg'
  }
  return blob ? new File([blob], `${sinExtension(nombre)}.${extension}`, { type: blob.type }) : null
}

/** Decodifica aplicando la orientación EXIF. Quien la llama cierra el bitmap (`close()`). */
export const abrirImagen = (blob) => createImageBitmap(blob, { imageOrientation: 'from-image' })

/**
 * Dibuja `bitmap` según el `estado` del editor (giro, espejo, enderezado, recorte 4:5, filtro y ajustes) en un lienzo de exactamente
 * 1080×1350 px y lo exporta (WebP, o JPEG si no hay WebP). Una imagen más chica se agranda hasta llenar el lienzo
 * (sin ganar detalle). Rechaza si el navegador no da contexto de canvas o no exporta.
 */
export async function exportarFoto(bitmap, estado, nombre = 'foto') {
  const canvas = document.createElement('canvas')
  canvas.width = SALIDA.ancho
  canvas.height = SALIDA.alto
  const contexto = canvas.getContext('2d')
  if (!contexto) throw new Error('canvas no disponible')
  contexto.imageSmoothingEnabled = true
  contexto.imageSmoothingQuality = 'high'
  contexto.filter = filtroCss(estado)
  contexto.setTransform(...matrizExportacion(bitmap.width, bitmap.height, estado, SALIDA))
  contexto.drawImage(bitmap, 0, 0)
  if (hayAjustesPixel(estado)) {
    // Ajustes que el filtro CSS no cubre (luces, sombras, temperatura, curvas, viñeta, grano...): por pixel, a tamaño final.
    contexto.setTransform(1, 0, 0, 1, 0, 0)
    contexto.filter = 'none'
    const imagen = contexto.getImageData(0, 0, SALIDA.ancho, SALIDA.alto)
    contexto.putImageData(procesarPixeles(imagen, estado), 0, 0)
  }
  const capas = estado.capas ?? []
  // Los stickers de imagen se descargan antes de tocar el lienzo (dibujar es síncrono).
  const imagenes = hayStickersDeImagen(capas) ? await precargarStickers(capas) : new Map()
  if (capas.length > 0 || (estado.marco && estado.marco !== 'ninguno')) {
    // Marco y capas de texto/emoji van encima, a tamaño final y sin filtro ni ajustes.
    contexto.setTransform(1, 0, 0, 1, 0, 0)
    contexto.filter = 'none'
    dibujarMarco(contexto, estado.marco, SALIDA)
    dibujarCapas(contexto, capas, SALIDA, imagenes)
  }
  const archivo = await codificar(canvas, nombre)
  if (!archivo) throw new Error('no se pudo exportar la imagen')
  return archivo
}

/** "Saltar edición": recorte centrado 4:5 a 1080×1350 sin ajustes. */
export async function exportarSinEdicion(archivo) {
  const bitmap = await abrirImagen(archivo)
  try {
    return await exportarFoto(bitmap, estadoInicial(), archivo.name)
  } finally {
    bitmap.close?.()
  }
}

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
    return (await codificar(canvas, archivo.name)) ?? archivo
  } catch {
    return archivo
  } finally {
    bitmap?.close?.()
  }
}
