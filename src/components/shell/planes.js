import { urlPortada } from '../../utils/imagenes'
import { fechaCorta } from '../../utils/fechasUi'

/**
 * "Tus planes": eventos del carrito local y eventos a los que voy (`asistencias`: lista de eventos).
 * Agrupa por evento, suma entradas y ordena por fecha. Excluye eventos inexistentes (no están en `eventosPorId` ni en
 * `asistencias`) y pasados (antes de hoy). Etiquetas: "Hoy · 2 entradas", "Vie 20/09 · Voy" y, con ambos,
 * "Vie 20/09 · Voy · 2 entradas". El primero (más próximo) queda marcado `activo`.
 * Devuelve `[{ id, titulo, imagen, etiqueta, activo }]`.
 */
export function planesDesdeCarrito(items, eventosPorId, hoy = new Date(), asistencias = []) {
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const cantidades = new Map()
  for (const { publicacionId, cantidad } of items ?? []) {
    cantidades.set(publicacionId, (cantidades.get(publicacionId) ?? 0) + (Number(cantidad) || 0))
  }
  const voy = new Map((asistencias ?? []).filter(Boolean).map((evento) => [evento.id, evento]))
  const ids = new Set([...cantidades.keys(), ...voy.keys()])

  return [...ids]
    .map((id) => ({ evento: eventosPorId?.[id] ?? voy.get(id), total: cantidades.get(id) ?? 0, voy: voy.has(id) }))
    .filter(({ evento }) => evento && !Number.isNaN(new Date(evento.fechaEvento).getTime()))
    .filter(({ evento }) => new Date(evento.fechaEvento) >= inicioHoy)
    .sort((a, b) => new Date(a.evento.fechaEvento) - new Date(b.evento.fechaEvento))
    .map(({ evento, total, voy: asiste }, i) => {
      const partes = [fechaCorta(evento.fechaEvento, hoy)]
      if (asiste) partes.push('Voy')
      if (total > 0) partes.push(`${total} ${total === 1 ? 'entrada' : 'entradas'}`)
      return {
        id: evento.id,
        titulo: evento.titulo,
        imagen: urlPortada(evento),
        etiqueta: partes.join(' · '),
        activo: i === 0,
      }
    })
}
