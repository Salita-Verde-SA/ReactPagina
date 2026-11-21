import { urlPortada } from '../../utils/imagenes'
import { fechaCorta } from '../../utils/fechasUi'

/**
 * "Tus planes" a partir del carrito local: agrupa por evento, suma entradas y ordena por fecha.
 * Excluye eventos inexistentes (no están en `eventosPorId`) y pasados (antes de hoy).
 * El primero (más próximo) queda marcado `activo`.
 * Devuelve `[{ id, titulo, imagen, etiqueta, activo }]`.
 */
export function planesDesdeCarrito(items, eventosPorId, hoy = new Date()) {
  const inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const cantidades = new Map()
  for (const { publicacionId, cantidad } of items ?? []) {
    cantidades.set(publicacionId, (cantidades.get(publicacionId) ?? 0) + (Number(cantidad) || 0))
  }

  return [...cantidades.entries()]
    .map(([id, total]) => ({ evento: eventosPorId?.[id], total }))
    .filter(({ evento }) => evento && !Number.isNaN(new Date(evento.fechaEvento).getTime()))
    .filter(({ evento }) => new Date(evento.fechaEvento) >= inicioHoy)
    .sort((a, b) => new Date(a.evento.fechaEvento) - new Date(b.evento.fechaEvento))
    .map(({ evento, total }, i) => ({
      id: evento.id,
      titulo: evento.titulo,
      imagen: urlPortada(evento),
      etiqueta: `${fechaCorta(evento.fechaEvento, hoy)} · ${total} ${total === 1 ? 'entrada' : 'entradas'}`,
      activo: i === 0,
    }))
}
