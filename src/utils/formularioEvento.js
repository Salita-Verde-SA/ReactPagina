import { generosData, lugaresData, subtiposPorLugar } from './catalogos'

/** Fila vacía de tipo de entrada del formulario. */
export function tipoEntradaVacio(id = Date.now()) {
  return { id, nombre: '', precio: '', cupo: '' }
}

/** Estado inicial del formulario de evento (todo como texto/booleano de los inputs). */
export function formularioVacio() {
  return {
    titulo: '',
    descripcion: '',
    fechaEvento: '',
    idLugarSeleccionado: '',
    entradasTotales: '',
    cobraEntrada: false,
    tiposEntrada: [tipoEntradaVacio()],
    generaQrUnico: false,
    verificacionEdad: false,
    edadMinima: '',
    fotoEvento: null,
    fotoPreview: null,
    aceptaMercadoPago: false,
    tieneColaboradores: false,
    colaboradoresTexto: '',
    tipoEvento: '', // género (slug)
    capacidadMaximaHabilitada: '',
    linkUbicacion: '',
    contactoPublico: '',
    esAccesible: false,
  }
}

/** Géneros `{ id, label }` permitidos para un tipo de lugar (enum); todos si el tipo no tiene subtipos propios. */
export function generosParaTipoLugar(tipoLugar) {
  const idLugar = lugaresData.find((l) => l.tipoLugar === tipoLugar)?.id
  const lista = (idLugar && subtiposPorLugar[idLugar]) || generosData
  return lista.map(({ id, label }) => ({ id, label }))
}

const aTexto = (valor) => (valor === null || valor === undefined ? '' : String(valor))
const aEntero = (valor) => {
  const n = parseInt(valor, 10)
  return Number.isNaN(n) ? null : n
}

/** `2026-12-05T22:00` -> `2026-12-05T22:00:00`; vacío -> null. */
function fechaIso(fechaForm) {
  if (!fechaForm) return null
  return fechaForm.length === 16 ? `${fechaForm}:00` : fechaForm
}

/**
 * Cuerpo `PublicacionRequest` a partir del estado del formulario. Puro: no incluye `publicadorId`
 * ni campos de servidor (likes, visible, portada, disponibles).
 * @param {object} form Estado del formulario.
 * @param {{tipoLugar?: string}} [opciones] Tipo del lugar elegido (se agrega a las etiquetas).
 */
export function publicacionDesdeForm(form, { tipoLugar } = {}) {
  const iso = fechaIso(form.fechaEvento)
  const cobra = !!form.cobraEntrada
  return {
    titulo: (form.titulo || '').trim(),
    contenido: form.descripcion,
    lugarId: form.idLugarSeleccionado,
    genero: form.tipoEvento,
    etiquetas: [form.tipoEvento, tipoLugar].filter(Boolean),
    fechaEvento: iso,
    horaEvento: iso ? iso.slice(11, 16) : null,
    entradasTotales: aEntero(form.entradasTotales) || 0,
    cobraEntrada: cobra,
    tiposEntrada: cobra
      ? (form.tiposEntrada || []).map((t) => ({
          nombre: (t.nombre || '').trim(),
          precio: t.precio === '' ? null : Number(t.precio),
          cupo: t.cupo === '' ? null : aEntero(t.cupo),
        }))
      : [],
    verificacionEdad: !!form.verificacionEdad,
    edadMinima: form.verificacionEdad ? aEntero(form.edadMinima) : null,
    capacidadMaximaHabilitada: aEntero(form.capacidadMaximaHabilitada),
    linkUbicacion: (form.linkUbicacion || '').trim(),
    contactoPublico: (form.contactoPublico || '').trim(),
    esAccesible: !!form.esAccesible,
    aceptaMercadoPago: cobra && !!form.aceptaMercadoPago,
    generaQrUnico: cobra && !!form.generaQrUnico,
    tieneColaboradores: !!form.tieneColaboradores,
    colaboradoresTexto: form.tieneColaboradores ? (form.colaboradoresTexto || '').trim() : '',
  }
}

/** Estado del formulario a partir de una publicación de la API (inversa de `publicacionDesdeForm`). */
export function formDesdePublicacion(publicacion) {
  const tipos = Array.isArray(publicacion.tiposEntrada) ? publicacion.tiposEntrada : []
  return {
    ...formularioVacio(),
    titulo: aTexto(publicacion.titulo),
    descripcion: aTexto(publicacion.contenido),
    fechaEvento: aTexto(publicacion.fechaEvento).slice(0, 16),
    idLugarSeleccionado: aTexto(publicacion.lugarId),
    entradasTotales: publicacion.entradasTotales ? aTexto(publicacion.entradasTotales) : '',
    cobraEntrada: !!publicacion.cobraEntrada,
    tiposEntrada: tipos.length
      ? tipos.map((t, i) => ({ id: `tipo-${i}`, nombre: aTexto(t.nombre), precio: aTexto(t.precio), cupo: aTexto(t.cupo) }))
      : [tipoEntradaVacio()],
    generaQrUnico: !!publicacion.generaQrUnico,
    verificacionEdad: !!publicacion.verificacionEdad,
    edadMinima: aTexto(publicacion.edadMinima),
    aceptaMercadoPago: !!publicacion.aceptaMercadoPago,
    tieneColaboradores: !!publicacion.tieneColaboradores,
    colaboradoresTexto: aTexto(publicacion.colaboradoresTexto),
    tipoEvento: aTexto(publicacion.genero),
    capacidadMaximaHabilitada: aTexto(publicacion.capacidadMaximaHabilitada),
    linkUbicacion: aTexto(publicacion.linkUbicacion),
    contactoPublico: aTexto(publicacion.contactoPublico),
    esAccesible: !!publicacion.esAccesible,
  }
}
