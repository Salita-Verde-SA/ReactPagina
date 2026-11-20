import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import { api } from './api'
import {
  buscarEventos,
  obtenerEvento,
  misEventos,
  crearEvento,
  actualizarEvento,
  eliminarEvento,
  subirPortada,
} from './eventosService'

const pagina = { contenido: [{ id: 'a' }], pagina: 0, tamanio: 12, totalElementos: 1, totalPaginas: 1 }

beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset())
})

describe('buscarEventos', () => {
  it('arma la query omitiendo vacíos y devuelve la página', async () => {
    api.get.mockResolvedValue(pagina)
    const resultado = await buscarEventos({ q: 'techno', tipoLugar: '', genero: null, localidad: undefined, page: 2 })
    expect(api.get).toHaveBeenCalledWith('/publicaciones?q=techno&page=2', undefined)
    expect(resultado).toBe(pagina)
  })

  it('sin filtros llama a /publicaciones sin query', async () => {
    api.get.mockResolvedValue(pagina)
    await buscarEventos()
    expect(api.get).toHaveBeenCalledWith('/publicaciones', undefined)
  })

  it('codifica valores, conserva el 0 numérico y pasa la señal', async () => {
    api.get.mockResolvedValue(pagina)
    const signal = new AbortController().signal
    await buscarEventos({ q: 'a&b c', precioMax: 0 }, { signal })
    expect(api.get).toHaveBeenCalledWith('/publicaciones?q=a%26b%20c&precioMax=0', { signal })
  })
})

describe('operaciones sobre un evento', () => {
  it('obtenerEvento pide /publicaciones/{id}', async () => {
    api.get.mockResolvedValue({ id: 'x' })
    expect(await obtenerEvento('x')).toEqual({ id: 'x' })
    expect(api.get).toHaveBeenCalledWith('/publicaciones/x', undefined)
  })

  it('misEventos pide /publicaciones/mias con página e incluirPasados', async () => {
    api.get.mockResolvedValue(pagina)
    await misEventos({ page: 1, size: 5, incluirPasados: true })
    expect(api.get).toHaveBeenCalledWith('/publicaciones/mias?page=1&size=5&incluirPasados=true', undefined)
    await misEventos()
    expect(api.get).toHaveBeenLastCalledWith('/publicaciones/mias', undefined)
  })

  it('crearEvento hace POST con el cuerpo', async () => {
    api.post.mockResolvedValue({ id: 'n' })
    await crearEvento({ titulo: 'T' })
    expect(api.post).toHaveBeenCalledWith('/publicaciones', { titulo: 'T' })
  })

  it('actualizarEvento hace PUT al id', async () => {
    api.put.mockResolvedValue({ id: 'n' })
    await actualizarEvento('n', { titulo: 'U' })
    expect(api.put).toHaveBeenCalledWith('/publicaciones/n', { titulo: 'U' })
  })

  it('eliminarEvento hace DELETE al id', async () => {
    api.delete.mockResolvedValue(null)
    await eliminarEvento('n')
    expect(api.delete).toHaveBeenCalledWith('/publicaciones/n')
  })

  it('subirPortada envía FormData con el campo archivo', async () => {
    api.post.mockResolvedValue(null)
    const archivo = new File(['x'], 'p.png', { type: 'image/png' })
    await subirPortada('n', archivo)
    const [ruta, body] = api.post.mock.calls[0]
    expect(ruta).toBe('/publicaciones/n/portada')
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('archivo')).toBe(archivo)
  })
})
