import { api, construirUrl } from './api'

/**
 * Captura de señales de comportamiento (vistas, búsquedas y filtros) para ordenar mejor las recomendaciones.
 * Reglas de privacidad: solo con sesión, nunca con la personalización pausada y nunca con Do Not Track o Global
 * Privacy Control; la cola vive solo en memoria (jamás en localStorage); se envía en lotes cada 10 s, al llegar a 20
 * y con `navigator.sendBeacon` al ocultar la página. El servidor decide qué guarda: acá solo se manda lo mínimo.
 */
export const MAX_COLA = 20
export const INTERVALO_MS = 10_000

const ORDEN_PERMANENCIA = { CORTA: 0, MEDIA: 1, LARGA: 2 }

/** Clave de deduplicación de una señal dentro de la cola. */
export function claveSenal(senal) {
  if (senal.tipo === 'BUSQUEDA') return `BUSQUEDA:${String(senal.termino ?? '').trim().toLowerCase()}`
  if (senal.tipo === 'FILTRO') {
    const f = senal.filtros ?? {}
    return `FILTRO:${JSON.stringify(Object.keys(f).sort().map((k) => [k, f[k] ?? null]))}`
  }
  return `${senal.tipo}:${senal.publicacionId}`
}

/**
 * Agrega una señal a la cola sin mutarla: la misma señal no se repite (de un detalle repetido queda el tramo
 * mayor) y la cola nunca pasa de `max` (descarta lo más viejo).
 */
export function agregarACola(cola, senal, max = MAX_COLA) {
  const clave = claveSenal(senal)
  const indice = cola.findIndex((s) => claveSenal(s) === clave)
  if (indice >= 0) {
    const previa = cola[indice]
    if (senal.tipo === 'VISTA_DETALLE' && (ORDEN_PERMANENCIA[senal.permanencia] ?? 0) > (ORDEN_PERMANENCIA[previa.permanencia] ?? 0)) {
      return cola.map((s, i) => (i === indice ? senal : s))
    }
    return cola
  }
  const siguiente = [...cola, senal]
  return siguiente.length > max ? siguiente.slice(siguiente.length - max) : siguiente
}

const MIN_BUSQUEDA = 3
const MAX_TERMINO = 100

/** Señal de búsqueda de eventos: solo con 3 o más caracteres. El servidor se queda únicamente con términos del catálogo. */
export function senalDeBusqueda(texto) {
  if (typeof texto !== 'string') return null
  const termino = texto.trim().slice(0, MAX_TERMINO)
  return termino.length >= MIN_BUSQUEDA ? { tipo: 'BUSQUEDA', termino } : null
}

/** Señal de filtros aplicados: solo género, tipo de lugar y localidad (nunca precio ni fechas). */
export function senalDeFiltros(filtros) {
  if (!filtros) return null
  const elegidos = {}
  if (filtros.genero) elegidos.genero = filtros.genero
  if (filtros.tipoLugar) elegidos.tipoLugar = filtros.tipoLugar
  if (filtros.localidad && filtros.localidad !== 'TODAS') elegidos.localidad = filtros.localidad
  return Object.keys(elegidos).length > 0 ? { tipo: 'FILTRO', filtros: elegidos } : null
}

let haySesion = false
let pausada = false
let cola = []
let tarjetasVistas = new Set()
let temporizador = null

/** Do Not Track (`'1'`) o Global Privacy Control (`true`): en ese dispositivo no se registra comportamiento. */
function rastreoBloqueado() {
  if (typeof navigator === 'undefined') return false
  return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true
}

function puedeRegistrar() {
  return haySesion && !pausada && !rastreoBloqueado()
}

function vaciar() {
  cola = []
}

function configurar({ haySesion: sesion = haySesion, pausada: pausa = pausada } = {}) {
  const sesionCerrada = haySesion && !sesion
  const sesionNueva = !haySesion && sesion
  const recienPausada = !pausada && pausa
  haySesion = sesion
  pausada = pausa
  if (sesionCerrada || sesionNueva || recienPausada) vaciar()
  if (sesionCerrada || sesionNueva) tarjetasVistas = new Set()
}

function registrar(senal) {
  if (!senal || !puedeRegistrar()) return false
  if (senal.tipo === 'VISTA_TARJETA') {
    if (tarjetasVistas.has(senal.publicacionId)) return false
    tarjetasVistas.add(senal.publicacionId)
  }
  const antes = cola
  cola = agregarACola(cola, senal)
  if (cola === antes) return false
  if (cola.length >= MAX_COLA) enviar()
  return true
}

/** Envía la cola con `api.post` (sin reintentos: son señales débiles) y la deja vacía. */
function enviar() {
  if (cola.length === 0) return false
  const lote = cola
  cola = []
  api.post('/senales', { senales: lote }).catch(() => {})
  return true
}

/** Envío al ocultar la página: `sendBeacon` (sobrevive al cierre); sin soporte, cae a `api.post`. */
function enviarConBeacon() {
  if (cola.length === 0) return false
  if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return enviar()
  const lote = cola
  cola = []
  const cuerpo = new Blob([JSON.stringify({ senales: lote })], { type: 'application/json' })
  navigator.sendBeacon(construirUrl('/senales'), cuerpo)
  return true
}

function alOcultar() {
  if (document.visibilityState === 'hidden') enviarConBeacon()
}

function iniciar() {
  if (temporizador !== null) return
  temporizador = setInterval(enviar, INTERVALO_MS)
  document.addEventListener('visibilitychange', alOcultar)
  window.addEventListener('pagehide', enviarConBeacon)
}

function detener() {
  if (temporizador !== null) clearInterval(temporizador)
  temporizador = null
  document.removeEventListener('visibilitychange', alOcultar)
  window.removeEventListener('pagehide', enviarConBeacon)
  vaciar()
}

export const senalesService = {
  configurar,
  rastreoBloqueado,
  puedeRegistrar,
  registrar,
  enviar,
  enviarConBeacon,
  vaciar,
  iniciar,
  detener,
}
