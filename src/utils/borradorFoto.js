/**
 * Serialización del estado del editor de fotos para guardarlo como borrador y restaurarlo (funciones puras). El servidor solo
 * valida que sea JSON plano y acotado (<= 32 KB); aquí se valida el significado: al restaurar, todo se acota a su rango y
 * se descarta lo que no se entiende, así un borrador viejo, de otra versión o manipulado nunca rompe el editor.
 */
import { FUENTES, MARCOS, TAM_MAXIMO, TAM_MINIMO } from './capasFoto'
import { FILTROS, estadoInicial } from './edicionFoto'

export const VERSION_BORRADOR = 1
const MAXIMO_CAPAS = 50
const MAXIMO_TEXTO = 120
const MAXIMA_LEYENDA = 140

const acotar = (v, minimo, maximo) => Math.min(maximo, Math.max(minimo, v))
const numero = (v, minimo, maximo, porDefecto) => (typeof v === 'number' && Number.isFinite(v) ? acotar(v, minimo, maximo) : porDefecto)
const COLOR = /^#[0-9a-f]{6}$/i

/** Rango de cada valor numérico del estado: `[mínimo, máximo]`. El valor por defecto es el de `estadoInicial`. */
const RANGOS = {
  zoom: [1, 4],
  cx: [0, 1],
  cy: [0, 1],
  angulo: [-15, 15],
  brillo: [-50, 50],
  contraste: [-50, 50],
  saturacion: [-50, 50],
  luces: [-100, 100],
  sombras: [-100, 100],
  temperatura: [-100, 100],
  tinte: [-100, 100],
  vibrancia: [-100, 100],
  nitidez: [0, 100],
  vineta: [0, 100],
  grano: [0, 100],
  curvaSombras: [-50, 50],
  curvaMedios: [-50, 50],
  curvaLuces: [-50, 50],
}

/** El estado del editor + la descripción, listo para `JSON.stringify` y enviar como `estado`. */
export function estadoParaBorrador(estado, leyenda = '') {
  const base = estadoInicial()
  const plano = { v: VERSION_BORRADOR }
  for (const clave of Object.keys(base)) {
    if (clave !== 'capas') plano[clave] = estado[clave]
  }
  plano.capas = (estado.capas ?? []).map((capa) => ({ ...capa, fondo: { ...capa.fondo } }))
  plano.leyenda = (leyenda ?? '').trim()
  return plano
}

function capaValida(capa) {
  if (!capa || typeof capa !== 'object' || typeof capa.id !== 'string' || !capa.id || capa.id.length > 40) return null
  if (capa.tipo !== 'texto' && capa.tipo !== 'sticker') return null
  if (capa.tipo === 'sticker' && (typeof capa.paquete !== 'string' || typeof capa.stickerId !== 'string' || !capa.paquete || !capa.stickerId)) return null
  const fondo = capa.fondo && typeof capa.fondo === 'object' ? capa.fondo : {}
  const rotacion = numero(capa.rotacion, -1e6, 1e6, 0)
  return {
    id: capa.id,
    tipo: capa.tipo,
    texto: capa.tipo === 'texto' && typeof capa.texto === 'string' ? capa.texto.slice(0, MAXIMO_TEXTO) : '',
    ...(capa.tipo === 'sticker' ? { paquete: capa.paquete, stickerId: capa.stickerId } : {}),
    x: numero(capa.x, 0, 1, 0.5),
    y: numero(capa.y, 0, 1, 0.5),
    tam: numero(capa.tam, TAM_MINIMO, TAM_MAXIMO, capa.tipo === 'sticker' ? 0.2 : 0.08),
    rotacion: ((((rotacion + 180) % 360) + 360) % 360) - 180,
    fuente: FUENTES.some((f) => f.id === capa.fuente) ? capa.fuente : 'figtree',
    peso: [400, 700, 900].includes(capa.peso) ? capa.peso : 700,
    color: typeof capa.color === 'string' && COLOR.test(capa.color) ? capa.color : '#ffffff',
    alineacion: ['izq', 'centro', 'der'].includes(capa.alineacion) ? capa.alineacion : 'centro',
    espaciado: numero(capa.espaciado, -5, 40, 0),
    opacidad: numero(capa.opacidad, 0, 1, 1),
    fondo: {
      activo: typeof fondo.activo === 'boolean' ? fondo.activo : false,
      color: typeof fondo.color === 'string' && COLOR.test(fondo.color) ? fondo.color : '#000000',
      opacidad: numero(fondo.opacidad, 0, 1, 0.55),
    },
    sombra: typeof capa.sombra === 'boolean' ? capa.sombra : true,
  }
}

/** Devuelve `{ estado, leyenda }` válidos a partir del JSON guardado (cualquier cosa rara = estado inicial). */
export function restaurarBorrador(json) {
  const estado = estadoInicial()
  if (!json || typeof json !== 'object' || Array.isArray(json)) return { estado, leyenda: '' }
  for (const [clave, [minimo, maximo]] of Object.entries(RANGOS)) {
    estado[clave] = numero(json[clave], minimo, maximo, estado[clave])
  }
  estado.giro = [0, 90, 180, 270].includes(json.giro) ? json.giro : 0
  estado.espejo = json.espejo === true
  estado.filtro = FILTROS.some((f) => f.id === json.filtro) ? json.filtro : 'original'
  estado.marco = MARCOS.includes(json.marco) ? json.marco : 'ninguno'
  estado.capas = (Array.isArray(json.capas) ? json.capas : []).map(capaValida).filter(Boolean).slice(0, MAXIMO_CAPAS)
  const leyenda = typeof json.leyenda === 'string' ? json.leyenda.slice(0, MAXIMA_LEYENDA) : ''
  return { estado, leyenda }
}
