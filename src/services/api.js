/**
 * Cliente HTTP único del frontend.
 * La base se toma de VITE_API_URL y, si no existe o está vacía, se usa `/api`
 * (proxy de Vite en desarrollo, nginx en Docker).
 */

const BASE_POR_DEFECTO = '/api'

function obtenerBase() {
  const base = import.meta.env.VITE_API_URL || BASE_POR_DEFECTO
  return base.replace(/\/+$/, '')
}

/** URL base de la API ya normalizada (sin barra final). */
export const API_BASE_URL = obtenerBase()

/**
 * Arma la URL completa de un recurso de la API. También sirve para las `src` de imágenes.
 * @param {string} ruta Ruta relativa a la base, con o sin barra inicial (`/usuarios/1`).
 */
export function construirUrl(ruta) {
  const rutaNormalizada = ruta.startsWith('/') ? ruta : `/${ruta}`
  return `${obtenerBase()}${rutaNormalizada}`
}

/**
 * Reemplazo directo de `fetch` para la API: agrega `credentials: 'include'` y devuelve
 * el `Response` crudo. No lanza por el status HTTP; un 401 fuera de `/auth/*` avisa a los oyentes de `alRecibir401`.
 */
export async function apiFetch(ruta, opciones = {}) {
  const response = await fetch(construirUrl(ruta), { ...opciones, credentials: 'include' })
  if (response?.status === 401 && !esRutaDeAuth(ruta)) oyentes401.forEach((oyente) => oyente(ruta))
  return response
}

const oyentes401 = new Set()
const esRutaDeAuth = (ruta) => /^\/?auth\//.test(ruta)

/**
 * Registra un oyente que se llama cuando una petición fuera de `/auth/*` devuelve 401 (la sesión dejó de valer).
 * Devuelve la función para darlo de baja.
 */
export function alRecibir401(oyente) {
  oyentes401.add(oyente)
  return () => oyentes401.delete(oyente)
}

/** Error de una respuesta HTTP no exitosa. */
export class ApiError extends Error {
  constructor(status, datos, mensaje) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
    this.datos = datos
  }
}

/** Lee el cuerpo: `null` si está vacío, objeto si es JSON, texto en otro caso. */
async function parsearCuerpo(response) {
  if (response.status === 204) return null
  const texto = await response.text()
  if (!texto) return null
  try {
    return JSON.parse(texto)
  } catch {
    return texto
  }
}

function mensajeDeError(datos, status) {
  if (datos && typeof datos === 'object') {
    const mensaje = datos.mensaje || datos.message || datos.error
    if (mensaje) return mensaje
  }
  return `Error ${status} en la petición`
}

function esCuerpoCrudo(body) {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer
  )
}

async function pedirJson(metodo, ruta, body, opciones = {}) {
  const config = { ...opciones, method: metodo }
  if (body !== undefined) {
    if (esCuerpoCrudo(body)) {
      config.body = body
    } else {
      config.body = JSON.stringify(body)
      config.headers = { ...opciones.headers, 'Content-Type': 'application/json' }
    }
  }
  const response = await apiFetch(ruta, config)
  const datos = await parsearCuerpo(response)
  if (!response.ok) {
    throw new ApiError(response.status, datos, mensajeDeError(datos, response.status))
  }
  return datos
}

/** Helpers JSON: devuelven el JSON parseado (o `null`) y lanzan `ApiError` si `!response.ok`. */
export const api = {
  get: (ruta, opciones) => pedirJson('GET', ruta, undefined, opciones),
  post: (ruta, body, opciones) => pedirJson('POST', ruta, body, opciones),
  put: (ruta, body, opciones) => pedirJson('PUT', ruta, body, opciones),
  patch: (ruta, body, opciones) => pedirJson('PATCH', ruta, body, opciones),
  delete: (ruta, opciones) => pedirJson('DELETE', ruta, undefined, opciones),
}

/**
 * Subida multipart con progreso (`fetch` no informa el progreso de subida). Usa `XMLHttpRequest` con cookies,
 * la misma `construirUrl` y el mismo `ApiError`. `onProgreso(0..1)` se llama mientras sube; `signal` cancela
 * (rechaza con `AbortError`). Un fallo de red rechaza con `TypeError`, como `fetch`. Un 401 fuera de `/auth/*`
 * avisa a los oyentes de `alRecibir401`.
 */
api.subirConProgreso = (ruta, formData, { onProgreso, signal, metodo = 'POST' } = {}) =>
  new Promise((resolve, reject) => {
    const abortado = () => new DOMException('Subida cancelada', 'AbortError')
    if (signal?.aborted) {
      reject(abortado())
      return
    }
    const xhr = new XMLHttpRequest()
    xhr.open(metodo, construirUrl(ruta))
    xhr.withCredentials = true
    if (onProgreso) {
      xhr.upload.onprogress = (evento) => {
        if (evento.lengthComputable && evento.total > 0) onProgreso(Math.min(1, evento.loaded / evento.total))
      }
    }
    xhr.onload = () => {
      let datos = null
      if (xhr.responseText) {
        try {
          datos = JSON.parse(xhr.responseText)
        } catch {
          datos = xhr.responseText
        }
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(datos)
        return
      }
      if (xhr.status === 401 && !esRutaDeAuth(ruta)) oyentes401.forEach((oyente) => oyente(ruta))
      reject(new ApiError(xhr.status, datos, mensajeDeError(datos, xhr.status)))
    }
    xhr.onerror = () => reject(new TypeError('Error de red'))
    xhr.onabort = () => reject(abortado())
    signal?.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(formData)
  })
