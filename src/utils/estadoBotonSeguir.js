/**
 * Relación → apariencia y acción del botón de seguir (tabla de D14). Función pura.
 * `relacion`: `{ siguiendo, solicitado, teSigue, mutuo, privada, solicitudRecibidaId }` (de `GET /usuarios/{id}/relacion`).
 */
export function estadoBotonSeguir(relacion, { cargando = false } = {}) {
  const r = relacion ?? {}
  const puedeResponder = Boolean(r.solicitudRecibidaId)
  const comun = { solicitudRecibidaId: r.solicitudRecibidaId ?? null, puedeResponder }
  if (cargando) {
    return { ...comun, estado: 'cargando', texto: '', variante: 'secundario', accion: null, confirma: false }
  }
  if (r.siguiendo) {
    return {
      ...comun, estado: 'siguiendo', texto: 'Siguiendo', variante: 'secundario', accion: 'dejar',
      confirma: true, advierteReSolicitud: Boolean(r.privada),
    }
  }
  if (r.solicitado) {
    return { ...comun, estado: 'solicitado', texto: 'Solicitado', variante: 'secundario', accion: 'cancelar', confirma: false }
  }
  return {
    ...comun, estado: 'seguir', texto: r.teSigue ? 'Seguir también' : 'Seguir', variante: 'primario',
    accion: 'seguir', confirma: false, teSigue: Boolean(r.teSigue),
  }
}

/** La respuesta del servidor (`SIGUIENDO | SOLICITADO | NINGUNO`) es la verdad: se adopta sobre lo esperado. */
export function relacionTrasRespuesta(relacion, estado) {
  const siguiendo = estado === 'SIGUIENDO'
  const solicitado = estado === 'SOLICITADO'
  return { ...relacion, siguiendo, solicitado, mutuo: siguiendo && Boolean(relacion?.teSigue) }
}
