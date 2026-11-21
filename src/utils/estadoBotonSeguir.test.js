import { describe, expect, it } from 'vitest'
import { estadoBotonSeguir, relacionTrasRespuesta } from './estadoBotonSeguir'

const base = { siguiendo: false, solicitado: false, teSigue: false, mutuo: false, privada: false, solicitudRecibidaId: null }

describe('estadoBotonSeguir (tabla de D14)', () => {
  it('no sigo y no me sigue: Seguir, primario, seguir', () => {
    expect(estadoBotonSeguir(base)).toMatchObject({ estado: 'seguir', texto: 'Seguir', variante: 'primario', accion: 'seguir' })
  })

  it('no sigo pero me sigue: Seguir también', () => {
    expect(estadoBotonSeguir({ ...base, teSigue: true })).toMatchObject({
      estado: 'seguir', texto: 'Seguir también', variante: 'primario', accion: 'seguir',
    })
  })

  it('solicitud pendiente: Solicitado, secundario, cancela sin confirmación', () => {
    expect(estadoBotonSeguir({ ...base, solicitado: true, privada: true })).toMatchObject({
      estado: 'solicitado', texto: 'Solicitado', variante: 'secundario', accion: 'cancelar', confirma: false,
    })
  })

  it('sigo: Siguiendo, secundario, pide confirmación', () => {
    expect(estadoBotonSeguir({ ...base, siguiendo: true })).toMatchObject({
      estado: 'siguiendo', texto: 'Siguiendo', variante: 'secundario', accion: 'dejar', confirma: true, advierteReSolicitud: false,
    })
  })

  it('sigo a una cuenta privada: la confirmación advierte que habrá que volver a solicitar', () => {
    expect(estadoBotonSeguir({ ...base, siguiendo: true, privada: true }).advierteReSolicitud).toBe(true)
  })

  it('me mandó una solicitud: además ofrece Aceptar y Eliminar', () => {
    const e = estadoBotonSeguir({ ...base, teSigue: false, solicitudRecibidaId: 's9' })
    expect(e.solicitudRecibidaId).toBe('s9')
    expect(e.puedeResponder).toBe(true)
    expect(estadoBotonSeguir(base).puedeResponder).toBe(false)
  })

  it('"cargando" tiene prioridad sobre cualquier relación', () => {
    expect(estadoBotonSeguir({ ...base, siguiendo: true }, { cargando: true }).estado).toBe('cargando')
  })

  it('sin relación conocida se comporta como Seguir', () => {
    expect(estadoBotonSeguir(null).estado).toBe('seguir')
  })
})

describe('relacionTrasRespuesta', () => {
  it('SIGUIENDO marca siguiendo y limpia solicitado', () => {
    expect(relacionTrasRespuesta({ ...base, solicitado: true }, 'SIGUIENDO')).toMatchObject({ siguiendo: true, solicitado: false })
  })

  it('SOLICITADO marca solicitado y no siguiendo (la cuenta se volvió privada)', () => {
    expect(relacionTrasRespuesta(base, 'SOLICITADO')).toMatchObject({ siguiendo: false, solicitado: true })
  })

  it('NINGUNO limpia ambos y el mutuo se recalcula', () => {
    expect(relacionTrasRespuesta({ ...base, siguiendo: true, teSigue: true, mutuo: true }, 'NINGUNO')).toMatchObject({
      siguiendo: false, solicitado: false, mutuo: false, teSigue: true,
    })
  })

  it('SIGUIENDO con teSigue calcula mutuo', () => {
    expect(relacionTrasRespuesta({ ...base, teSigue: true }, 'SIGUIENDO').mutuo).toBe(true)
  })
})
