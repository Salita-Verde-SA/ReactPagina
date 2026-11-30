import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

vi.mock('../services/fototecaService', () => ({ FototecaService: { subir: vi.fn() } }))
vi.mock('../utils/imagenFototeca', () => ({ prepararFoto: vi.fn(async (f) => f) }))

import { FototecaService } from '../services/fototecaService'
import { prepararFoto } from '../utils/imagenFototeca'
import { useSubidaFotos } from './useSubidaFotos'

const archivo = (nombre) => new File(['x'], nombre, { type: 'image/jpeg' })

beforeEach(() => {
  FototecaService.subir.mockReset()
  prepararFoto.mockClear()
})

describe('useSubidaFotos', () => {
  it('elegir agrega a la cola como pendientes y recorta a los lugares libres', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 3 }))
    let recortadas
    act(() => {
      recortadas = result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    expect(recortadas).toBe(0)
    expect(result.current.items.map((i) => [i.nombre, i.estado])).toEqual([['a.jpg', 'pendiente'], ['b.jpg', 'pendiente']])
    act(() => {
      recortadas = result.current.elegir([archivo('c.jpg'), archivo('d.jpg'), archivo('e.jpg')])
    })
    expect(recortadas).toBe(2)
    expect(result.current.items.map((i) => i.nombre)).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])
  })

  it('sin lugares libres no agrega nada y avisa cuántas recortó', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 0 }))
    let recortadas
    act(() => {
      recortadas = result.current.elegir([archivo('a.jpg')])
    })
    expect(recortadas).toBe(1)
    expect(result.current.items).toEqual([])
  })

  it('sube en secuencia (una a la vez), prepara cada foto y reporta el progreso por archivo', async () => {
    const orden = []
    FototecaService.subir.mockImplementation(async (arch, leyenda, { onProgreso }) => {
      orden.push(`inicio ${arch.name}`)
      onProgreso(0.5)
      await Promise.resolve()
      orden.push(`fin ${arch.name}`)
      return { id: arch.name, leyenda }
    })
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5, albumId: 'a1' }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    act(() => result.current.ponerLeyenda(result.current.items[0].id, 'noche'))
    let resumen
    await act(async () => {
      resumen = await result.current.subir()
    })
    expect(orden).toEqual(['inicio a.jpg', 'fin a.jpg', 'inicio b.jpg', 'fin b.jpg'])
    expect(prepararFoto).toHaveBeenCalledTimes(2)
    expect(FototecaService.subir.mock.calls[0][1]).toBe('noche')
    expect(FototecaService.subir.mock.calls[0][2].albumId).toBe('a1')
    expect(FototecaService.subir.mock.calls[1][2].albumId).toBe('a1')
    expect(result.current.items.map((i) => i.estado)).toEqual(['listo', 'listo'])
    expect(result.current.items.every((i) => i.progreso === 1)).toBe(true)
    expect(resumen).toEqual({ subidas: 2, fallidas: 0 })
    expect(result.current.subiendo).toBe(false)
  })

  it('un error en un archivo queda en ese archivo con su mensaje y la cola sigue', async () => {
    FototecaService.subir
      .mockRejectedValueOnce(Object.assign(new Error('tamaño'), { status: 413 }))
      .mockResolvedValueOnce({ id: 'b' })
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    let resumen
    await act(async () => {
      resumen = await result.current.subir()
    })
    expect(result.current.items[0].estado).toBe('error')
    expect(result.current.items[0].error).toBe('La foto pesa demasiado. El máximo es 5 MB.')
    expect(result.current.items[1].estado).toBe('listo')
    expect(resumen).toEqual({ subidas: 1, fallidas: 1 })
  })

  it('mapea 409, 429 y la red caída a su copy', async () => {
    FototecaService.subir
      .mockRejectedValueOnce(Object.assign(new Error('x'), { status: 409 }))
      .mockRejectedValueOnce(Object.assign(new Error('x'), { status: 429 }))
      .mockRejectedValueOnce(new TypeError('red'))
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg'), archivo('c.jpg')])
    })
    await act(async () => {
      await result.current.subir()
    })
    const errores = result.current.items.map((i) => i.error)
    expect(errores[0]).toContain('máximo de 200 fotos')
    expect(errores[1]).toContain('muchas fotos seguidas')
    expect(errores[2]).toMatch(/conexión/i)
  })

  it('un 409 del album lleno tiene su propio copy, distinto del tope total', async () => {
    FototecaService.subir.mockRejectedValueOnce(Object.assign(new Error('El álbum ya tiene 30 fotos'), { status: 409 }))
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5, albumId: 'a1' }))
    act(() => {
      result.current.elegir([archivo('a.jpg')])
    })
    await act(async () => {
      await result.current.subir()
    })
    expect(result.current.items[0].error).toContain('El álbum ya tiene 30 fotos')
    expect(result.current.items[0].error).not.toContain('200')
  })

  it('cancelar aborta la subida en curso y deja pendientes las que no se subieron', async () => {
    let señal
    FototecaService.subir.mockImplementation((arch, leyenda, { signal }) => {
      señal = signal
      return new Promise((_, rechazar) => {
        signal.addEventListener('abort', () => rechazar(new DOMException('cancelada', 'AbortError')))
      })
    })
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    let promesa
    act(() => {
      promesa = result.current.subir()
    })
    await act(async () => {
      await Promise.resolve()
    })
    expect(result.current.subiendo).toBe(true)
    act(() => result.current.cancelar())
    await act(async () => {
      await promesa
    })
    expect(señal.aborted).toBe(true)
    expect(FototecaService.subir).toHaveBeenCalledTimes(1)
    expect(result.current.items.map((i) => i.estado)).toEqual(['pendiente', 'pendiente'])
    expect(result.current.subiendo).toBe(false)
  })

  it('quitar saca un pendiente de la cola', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    act(() => result.current.quitar(result.current.items[0].id))
    expect(result.current.items.map((i) => i.nombre)).toEqual(['b.jpg'])
  })

  it('las fotos recien elegidas no estan editadas ni preparadas', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg')])
    })
    expect(result.current.items[0]).toMatchObject({ editada: false, preparada: false })
  })

  it('aplicarEdicion reemplaza el archivo y la leyenda y marca la foto como editada y preparada', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    const editado = archivo('editada.webp')
    act(() => result.current.aplicarEdicion(result.current.items[0].id, editado, 'Atardecer'))
    expect(result.current.items[0]).toMatchObject({ archivo: editado, leyenda: 'Atardecer', editada: true, preparada: true, nombre: 'a.jpg' })
    expect(result.current.items[1]).toMatchObject({ editada: false, preparada: false })
  })

  it('una foto editada se sube tal cual (ya sale en 1080x1350): no se vuelve a preparar', async () => {
    FototecaService.subir.mockResolvedValue({ id: 'f' })
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg')])
    })
    const editado = archivo('editada.webp')
    act(() => result.current.aplicarEdicion(result.current.items[0].id, editado, ''))
    await act(async () => {
      await result.current.subir()
    })
    expect(prepararFoto).toHaveBeenCalledTimes(1)
    expect(FototecaService.subir.mock.calls[0][0]).toBe(editado)
  })

  it('quitarSinEditar saca solo las que todavia no se editaron', () => {
    const { result } = renderHook(() => useSubidaFotos({ lugares: 5 }))
    act(() => {
      result.current.elegir([archivo('a.jpg'), archivo('b.jpg'), archivo('c.jpg')])
    })
    act(() => result.current.aplicarEdicion(result.current.items[0].id, archivo('x.webp'), ''))
    act(() => result.current.quitarSinEditar())
    expect(result.current.items.map((i) => i.nombre)).toEqual(['a.jpg'])
  })
})
