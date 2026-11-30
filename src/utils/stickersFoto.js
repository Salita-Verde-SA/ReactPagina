/**
 * Catálogo de stickers del editor de fotos. Un paquete (`id`, `etiqueta`, `tipo`, `items`) es la unidad que aparece como
 * pestaña. Hoy hay un solo paquete, "Emojis" (glifos, sin descarga); más adelante un catálogo de imágenes con
 * transparencia (PNG/WebP/SVG) se enchufa con `registrarPaquete({ id, etiqueta, tipo: 'imagen', items: [{ id, etiqueta,
 * url }] })` sin tocar el resto: una capa guarda `{ tipo: 'sticker', paquete, stickerId }` y `resolverSticker` dice cómo
 * dibujarla (glifo o imagen). Nada de esto sale a la red todavía.
 */

const EMOJIS = ['😂', '❤️', '🔥', '😍', '🥳', '🎉', '✨', '💀', '😎', '🙌', '👏', '💃', '🕺', '🍻', '🍾', '🥂', '🎶', '🎤', '🎧', '🌙', '⭐', '💚', '😜', '🤩', '😘', '🤘', '✌️', '👀', '💯', '🙈', '🌹', '🍕', '🍔', '🎂']

export const PAQUETE_EMOJIS = {
  id: 'emojis',
  etiqueta: 'Emojis',
  tipo: 'emoji',
  items: EMOJIS.map((glifo) => ({ id: glifo, etiqueta: glifo })),
}

const registro = [PAQUETE_EMOJIS]

/** Paquetes disponibles, en orden de pestañas. */
export const paquetes = () => [...registro]

/** Agrega (o reemplaza por `id`) un paquete del catálogo. Los de imagen necesitan `items[].url`. */
export function registrarPaquete(paquete) {
  const i = registro.findIndex((p) => p.id === paquete.id)
  if (i === -1) registro.push(paquete)
  else registro[i] = paquete
}

/** Cómo dibujar un sticker: `{ tipo: 'emoji', glifo }`, `{ tipo: 'imagen', url, etiqueta }` o `null` si ya no existe. */
export function resolverSticker(paqueteId, stickerId) {
  const paquete = registro.find((p) => p.id === paqueteId)
  if (!paquete) return paqueteId === PAQUETE_EMOJIS.id || paqueteId === undefined ? { tipo: 'emoji', glifo: stickerId } : null
  if (paquete.tipo === 'emoji') return { tipo: 'emoji', glifo: stickerId }
  const item = paquete.items.find((i) => i.id === stickerId)
  return item?.url ? { tipo: 'imagen', url: item.url, etiqueta: item.etiqueta ?? stickerId } : null
}

export const claveSticker = (capa) => `${capa.paquete}:${capa.stickerId}`

/** Carga (una vez, con caché) las imágenes de los stickers de imagen de `capas`; devuelve un `Map` clave -> imagen. */
const cache = new Map()
export async function precargarStickers(capas) {
  const imagenes = new Map()
  await Promise.all(
    capas
      .filter((c) => c.tipo === 'sticker')
      .map(async (capa) => {
        const sticker = resolverSticker(capa.paquete, capa.stickerId)
        if (sticker?.tipo !== 'imagen') return
        const clave = claveSticker(capa)
        if (!cache.has(clave)) {
          cache.set(
            clave,
            new Promise((resolve) => {
              const img = new Image()
              img.crossOrigin = 'anonymous'
              img.onload = () => resolve(img)
              img.onerror = () => resolve(null)
              img.src = sticker.url
            })
          )
        }
        const img = await cache.get(clave)
        if (img) imagenes.set(clave, img)
      })
  )
  return imagenes
}

/** Hay algún sticker de imagen (necesita precarga antes de dibujar). */
export const hayStickersDeImagen = (capas) => capas.some((c) => c.tipo === 'sticker' && resolverSticker(c.paquete, c.stickerId)?.tipo === 'imagen')

/** Recientes (hasta 12) en `localStorage`; sin almacenamiento o con datos raros devuelve `[]` y no falla. */
const LLAVE_RECIENTES = 'fototeca:stickers-recientes:v1'
export function leerRecientes() {
  try {
    const lista = JSON.parse(globalThis.localStorage?.getItem(LLAVE_RECIENTES) ?? '[]')
    return Array.isArray(lista) ? lista.filter((r) => r && typeof r.paquete === 'string' && typeof r.stickerId === 'string').slice(0, 12) : []
  } catch {
    return []
  }
}
export function anotarReciente(paquete, stickerId) {
  const lista = [{ paquete, stickerId }, ...leerRecientes().filter((r) => !(r.paquete === paquete && r.stickerId === stickerId))].slice(0, 12)
  try {
    globalThis.localStorage?.setItem(LLAVE_RECIENTES, JSON.stringify(lista))
  } catch {
    // sin almacenamiento: no pasa nada
  }
  return lista
}
