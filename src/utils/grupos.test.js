import { describe, it, expect } from 'vitest'
import { rachas, textoEscribiendo, textoSistema, vistaPrevia } from './grupos'

const vos = { id: 'yo', nombre: 'Yo', alguien: false, esVos: true }
const ana = { id: 'a', nombre: 'Ana', alguien: false, esVos: false }
const juan = { id: 'j', nombre: 'Juan', alguien: false, esVos: false }
const luz = { id: 'l', nombre: 'Luz', alguien: false, esVos: false }
const alguien = { id: null, nombre: null, alguien: true, esVos: false }
const sis = (accion, actor, objetivos = [], nombre) => ({ accion, actor, objetivos, nombre })

describe('textoSistema', () => {
  it('creado: propio y ajeno', () => {
    expect(textoSistema(sis('CREADO', vos))).toBe('Creaste el grupo')
    expect(textoSistema(sis('CREADO', ana))).toBe('Ana creó el grupo')
  })

  it('agregado: uno, varios, vos como actor, vos como objetivo y "Alguien"', () => {
    expect(textoSistema(sis('AGREGADO', ana, [juan]))).toBe('Ana agregó a Juan')
    expect(textoSistema(sis('AGREGADO', ana, [juan, luz, vos]))).toBe('Ana te agregó')
    expect(textoSistema(sis('AGREGADO', ana, [juan, luz, ana, { ...ana, id: 'x', nombre: 'Xi' }]))).toBe('Ana agregó a Juan y 3 más')
    expect(textoSistema(sis('AGREGADO', vos, [juan, luz]))).toBe('Agregaste a Juan y 1 más')
    expect(textoSistema(sis('AGREGADO', ana, [alguien]))).toBe('Ana agregó a Alguien')
    expect(textoSistema(sis('AGREGADO', alguien, [vos]))).toBe('Alguien te agregó')
  })

  it('quitado y salió', () => {
    expect(textoSistema(sis('QUITADO', ana, [juan]))).toBe('Ana quitó a Juan')
    expect(textoSistema(sis('QUITADO', vos, [juan]))).toBe('Quitaste a Juan')
    expect(textoSistema(sis('QUITADO', ana, [vos]))).toBe('Ana te quitó')
    expect(textoSistema(sis('SALIO', juan, [juan]))).toBe('Juan salió del grupo')
    expect(textoSistema(sis('SALIO', vos, [vos]))).toBe('Saliste del grupo')
  })

  it('nombre y foto', () => {
    expect(textoSistema(sis('NOMBRE', ana, [], 'Cumple Lu'))).toBe('Ana cambió el nombre del grupo a «Cumple Lu»')
    expect(textoSistema(sis('NOMBRE', vos, [], 'Cumple Lu'))).toBe('Cambiaste el nombre del grupo a «Cumple Lu»')
    expect(textoSistema(sis('FOTO', ana))).toBe('Ana cambió la foto del grupo')
    expect(textoSistema(sis('FOTO', vos))).toBe('Cambiaste la foto del grupo')
  })

  it('administrador nombrado, incluida la promoción automática sin actor', () => {
    expect(textoSistema(sis('ADMIN_NOMBRADO', null, [ana]))).toBe('Ana ahora es administrador')
    expect(textoSistema(sis('ADMIN_NOMBRADO', juan, [vos]))).toBe('Ahora sos administrador')
  })

  it('sin datos devuelve texto vacío', () => {
    expect(textoSistema(null)).toBe('')
    expect(textoSistema(sis('DESCONOCIDA', ana))).toBe('')
  })
})

describe('rachas', () => {
  const m = (id, autorId, tipo = 'TEXTO') => ({ id, autorId, tipo })

  it('marca el inicio de cada racha del mismo autor', () => {
    const r = rachas([m('1', 'b'), m('2', 'b'), m('3', 'b'), m('4', 'c')])
    expect(r.map((x) => x.inicioRacha)).toEqual([true, false, false, true])
    expect(r.map((x) => x.mensaje.id)).toEqual(['1', '2', '3', '4'])
  })

  it('un mensaje de sistema corta la racha y no la inicia; volver el mismo autor la reinicia', () => {
    const r = rachas([m('1', 'b'), m('2', null, 'SISTEMA'), m('3', 'b'), m('4', 'b')])
    expect(r.map((x) => x.inicioRacha)).toEqual([true, false, true, false])
  })

  it('sin mensajes es una lista vacía', () => {
    expect(rachas([])).toEqual([])
  })
})

describe('textoEscribiendo', () => {
  it('uno, dos y varios', () => {
    expect(textoEscribiendo([])).toBe('')
    expect(textoEscribiendo(undefined)).toBe('')
    expect(textoEscribiendo([{ nombre: 'Ana' }])).toBe('Ana está escribiendo…')
    expect(textoEscribiendo([{ nombre: 'Ana' }, { nombre: 'Juan' }])).toBe('Ana y Juan están escribiendo…')
    expect(textoEscribiendo([{ nombre: 'Ana' }, { nombre: 'Juan' }, { nombre: 'Luz' }])).toBe('Varias personas están escribiendo…')
  })
})

describe('vistaPrevia', () => {
  const c = (ultimo) => ({ tipo: 'GRUPO', ultimoMensaje: ultimo })
  const t = new Date().toISOString()

  it('propio lleva "Vos:" y ajeno el nombre del autor', () => {
    expect(vistaPrevia(c({ autorId: 'yo', texto: 'hola', creado: t, tipo: 'TEXTO' }), 'yo')).toBe('Vos: hola')
    expect(vistaPrevia(c({ autorId: 'b', texto: 'hola', creado: t, tipo: 'TEXTO', autor: { id: 'b', nombre: 'Beto' } }), 'yo')).toBe('Beto: hola')
  })

  it('sistema usa el texto del evento', () => {
    expect(vistaPrevia(c({ tipo: 'SISTEMA', sistema: sis('AGREGADO', ana, [juan]), creado: t }), 'yo')).toBe('Ana agregó a Juan')
  })

  it('lugar y perfil compartidos: "Vos: Compartiste…" y "{autor} compartió…", nunca el nombre', () => {
    const beto = { id: 'b', nombre: 'Beto' }
    expect(vistaPrevia(c({ autorId: 'yo', tipo: 'LUGAR', creado: t }), 'yo')).toBe('Vos: Compartiste un lugar')
    expect(vistaPrevia(c({ autorId: 'b', tipo: 'LUGAR', creado: t, autor: beto }), 'yo')).toBe('Beto compartió un lugar')
    expect(vistaPrevia(c({ autorId: 'yo', tipo: 'PERFIL', creado: t }), 'yo')).toBe('Vos: Compartiste un perfil')
    expect(vistaPrevia(c({ autorId: 'b', tipo: 'PERFIL', creado: t, autor: beto }), 'yo')).toBe('Beto compartió un perfil')
    expect(vistaPrevia(c({ autorId: 'b', tipo: 'PERFIL', creado: t }), 'yo')).toBe('Alguien compartió un perfil')
    expect(vistaPrevia(c({ autorId: 'b', tipo: 'LUGAR', eliminado: true, creado: t }), 'yo')).toBe('Se eliminó este mensaje')
  })

  it('evento compartido y lápidas, sin título ni texto', () => {
    expect(vistaPrevia(c({ autorId: 'yo', tipo: 'EVENTO', creado: t }), 'yo')).toBe('Vos: Compartiste un evento')
    expect(vistaPrevia(c({ autorId: 'b', tipo: 'EVENTO', creado: t, autor: { id: 'b', nombre: 'Beto' } }), 'yo')).toBe('Beto compartió un evento')
    expect(vistaPrevia(c({ autorId: 'yo', eliminado: true, tipo: 'TEXTO', creado: t }), 'yo')).toBe('Eliminaste este mensaje')
    expect(vistaPrevia(c({ autorId: 'b', eliminado: true, tipo: 'TEXTO', creado: t }), 'yo')).toBe('Se eliminó este mensaje')
  })

  it('sin mensaje es texto vacío y una directa conserva el formato de siempre', () => {
    expect(vistaPrevia(c(null), 'yo')).toBe('')
    expect(vistaPrevia({ tipo: 'DIRECTA', ultimoMensaje: { autorId: 'yo', texto: 'hola', tipo: 'TEXTO' } }, 'yo')).toBe('Vos: hola')
    expect(vistaPrevia({ ultimoMensaje: { autorId: 'b', texto: 'hola', tipo: 'TEXTO' } }, 'yo')).toBe('hola')
  })
})
