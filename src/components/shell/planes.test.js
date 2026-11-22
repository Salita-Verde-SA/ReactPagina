import { describe, it, expect, vi } from 'vitest'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import { planesDesdeCarrito } from './planes'

const hoy = new Date(2026, 8, 14, 15, 0) // lunes 14/09/2026

const eventos = {
  a: { id: 'a', titulo: 'Peña Córdoba', fechaEvento: '2026-09-14T22:00:00', imagenPortada: '/img/a.png' },
  b: { id: 'b', titulo: 'Techno Night', fechaEvento: '2026-09-20T23:00:00', imagenPortada: '/img/b.png' },
  c: { id: 'c', titulo: 'Ya pasó', fechaEvento: '2026-09-10T23:00:00', imagenPortada: '/img/c.png' },
}

describe('planesDesdeCarrito', () => {
  it('agrupa por evento y suma las cantidades', () => {
    const items = [
      { publicacionId: 'a', tipoEntrada: 'General', cantidad: 1 },
      { publicacionId: 'a', tipoEntrada: 'VIP', cantidad: 1 },
    ]
    const [plan] = planesDesdeCarrito(items, eventos, hoy)
    expect(plan).toMatchObject({ id: 'a', titulo: 'Peña Córdoba', etiqueta: 'Hoy · 2 entradas' })
  })

  it('usa singular con una entrada y fecha corta para otros días', () => {
    const plan = planesDesdeCarrito([{ publicacionId: 'b', tipoEntrada: 'G', cantidad: 1 }], eventos, hoy)[0]
    expect(plan.etiqueta).toBe('Dom 20/09 · 1 entrada')
  })

  it('excluye eventos pasados e inexistentes', () => {
    const items = [
      { publicacionId: 'c', tipoEntrada: 'G', cantidad: 2 },
      { publicacionId: 'zzz', tipoEntrada: 'G', cantidad: 1 },
      { publicacionId: 'b', tipoEntrada: 'G', cantidad: 1 },
    ]
    expect(planesDesdeCarrito(items, eventos, hoy).map((p) => p.id)).toEqual(['b'])
  })

  it('ordena por fecha y marca como activo solo el primero', () => {
    const items = [
      { publicacionId: 'b', tipoEntrada: 'G', cantidad: 1 },
      { publicacionId: 'a', tipoEntrada: 'G', cantidad: 3 },
    ]
    const planes = planesDesdeCarrito(items, eventos, hoy)
    expect(planes.map((p) => p.id)).toEqual(['a', 'b'])
    expect(planes.map((p) => p.activo)).toEqual([true, false])
  })

  it('sin ítems devuelve lista vacía y expone la imagen de portada', () => {
    expect(planesDesdeCarrito([], eventos, hoy)).toEqual([])
    expect(planesDesdeCarrito([{ publicacionId: 'a', tipoEntrada: 'G', cantidad: 1 }], eventos, hoy)[0].imagen).toBe('/img/a.png')
  })

  it('suma las asistencias: "Voy" solo, y con entradas del mismo evento un único plan', () => {
    const items = [{ publicacionId: 'b', tipoEntrada: 'G', cantidad: 2 }]
    const planes = planesDesdeCarrito(items, eventos, hoy, [eventos.a, eventos.b])
    expect(planes.map((p) => p.id)).toEqual(['a', 'b'])
    expect(planes[0].etiqueta).toBe('Hoy · Voy')
    expect(planes[1].etiqueta).toBe('Dom 20/09 · Voy · 2 entradas')
  })

  it('las asistencias a eventos pasados no aparecen y sin carrito alcanzan para armar planes', () => {
    expect(planesDesdeCarrito([], {}, hoy, [eventos.c])).toEqual([])
    const [plan] = planesDesdeCarrito(undefined, {}, hoy, [eventos.b])
    expect(plan).toMatchObject({ id: 'b', etiqueta: 'Dom 20/09 · Voy', activo: true })
  })
})
