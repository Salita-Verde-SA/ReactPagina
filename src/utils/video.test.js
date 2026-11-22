import { describe, it, expect, vi } from 'vitest'
import { puedeReproducirVideo, validarVideoLocal, MAX_BYTES_VIDEO, MAX_SEGUNDOS_VIDEO } from './video'

const archivo = (tipo, bytes = 1000) => ({ type: tipo, size: bytes, name: 'v' })

describe('puedeReproducirVideo', () => {
  it('solo con puntero fino con hover, sin movimiento reducido y sin ahorro de datos', () => {
    expect(puedeReproducirVideo({ hoverFino: true, movimientoReducido: false, ahorroDatos: false })).toBe(true)
  })

  it('nunca en táctil', () => {
    expect(puedeReproducirVideo({ hoverFino: false, movimientoReducido: false, ahorroDatos: false })).toBe(false)
  })

  it('nunca con movimiento reducido ni con ahorro de datos', () => {
    expect(puedeReproducirVideo({ hoverFino: true, movimientoReducido: true, ahorroDatos: false })).toBe(false)
    expect(puedeReproducirVideo({ hoverFino: true, movimientoReducido: false, ahorroDatos: true })).toBe(false)
  })

  it('valores ausentes cuentan como no', () => {
    expect(puedeReproducirVideo({})).toBe(false)
    expect(puedeReproducirVideo()).toBe(false)
  })
})

describe('validarVideoLocal', () => {
  it('acepta un MP4 de 10 s y 6 MB y devuelve la duración', async () => {
    const leer = vi.fn().mockResolvedValue(10)
    expect(await validarVideoLocal(archivo('video/mp4', 6 * 1024 * 1024), leer)).toEqual({ ok: true, duracion: 10 })
    expect(await validarVideoLocal(archivo('video/webm', 100), vi.fn().mockResolvedValue(3.2))).toEqual({ ok: true, duracion: 3.2 })
  })

  it('rechaza otros tipos sin leer la duración', async () => {
    const leer = vi.fn()
    const r = await validarVideoLocal(archivo('video/quicktime'), leer)
    expect(r).toEqual({ ok: false, mensaje: 'Elegí un video MP4 o WebM.' })
    expect((await validarVideoLocal(archivo('image/png'), leer)).ok).toBe(false)
    expect(leer).not.toHaveBeenCalled()
  })

  it('rechaza lo que pesa más de 15 MB con el tamaño real en el mensaje', async () => {
    const leer = vi.fn()
    const r = await validarVideoLocal(archivo('video/mp4', 16 * 1024 * 1024), leer)
    expect(r).toEqual({ ok: false, mensaje: 'El video pesa 16 MB. El máximo es 15 MB.' })
    expect(MAX_BYTES_VIDEO).toBe(15 * 1024 * 1024)
    expect((await validarVideoLocal(archivo('video/mp4', MAX_BYTES_VIDEO), vi.fn().mockResolvedValue(5))).ok).toBe(true)
  })

  it('rechaza lo que dura más de 15 s con la duración redondeada', async () => {
    const r = await validarVideoLocal(archivo('video/mp4'), vi.fn().mockResolvedValue(22))
    expect(r).toEqual({ ok: false, mensaje: 'El video dura 22 s. El máximo es 15 s.' })
    expect(MAX_SEGUNDOS_VIDEO).toBe(15)
    expect((await validarVideoLocal(archivo('video/mp4'), vi.fn().mockResolvedValue(15.4))).ok).toBe(true)
    expect((await validarVideoLocal(archivo('video/mp4'), vi.fn().mockResolvedValue(15.6))).ok).toBe(false)
  })

  it('si no se puede leer la duración pide probar con otro archivo', async () => {
    const r = await validarVideoLocal(archivo('video/mp4'), vi.fn().mockRejectedValue(new Error('x')))
    expect(r).toEqual({ ok: false, mensaje: 'No pudimos leer el video. Probá con otro archivo.' })
    expect((await validarVideoLocal(null, vi.fn())).ok).toBe(false)
  })
})
