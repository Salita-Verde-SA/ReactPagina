import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./api', () => ({ api: { get: vi.fn() } }))

import { api } from './api'
import { secciones } from './inicioService'

beforeEach(() => api.get.mockReset())

describe('inicioService.secciones', () => {
  it('pide /inicio/secciones con tipo y localidad', async () => {
    api.get.mockResolvedValue({ secciones: [] })
    const signal = new AbortController().signal
    await secciones({ tipoLugar: 'BOLICHE', localidad: 'CAPITAL' }, { signal })
    expect(api.get).toHaveBeenCalledWith('/inicio/secciones?tipoLugar=BOLICHE&localidad=CAPITAL', { signal })
  })

  it('sin parámetros no manda query (catálogo Todo) y omite los vacíos', async () => {
    api.get.mockResolvedValue({ secciones: [] })
    await secciones()
    expect(api.get).toHaveBeenLastCalledWith('/inicio/secciones', undefined)
    await secciones({ tipoLugar: '', localidad: 'MAIPU' })
    expect(api.get).toHaveBeenLastCalledWith('/inicio/secciones?localidad=MAIPU', undefined)
  })
})
