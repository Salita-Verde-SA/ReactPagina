import { describe, it, expect } from 'vitest'
import {
  agruparPorDia,
  etiquetaDia,
  horaMensaje,
  fechaLista,
  vistaPreviaLista,
  esEventoCompartido,
  iconoCompartido,
  etiquetaNoLeidos,
  textoContador,
  MAX_MENSAJE,
} from './chat'

const AHORA = new Date(2026, 10, 22, 15, 0, 0) // 22/11/2026 15:00 local

const m = (id, autorId, y, mes, d, h, min) => ({ id, autorId, texto: id, creado: new Date(y, mes, d, h, min).toISOString() })

describe('etiquetaDia', () => {
  it('Hoy, Ayer, fecha sin año del año en curso y con año de otro año', () => {
    expect(etiquetaDia(new Date(2026, 10, 22, 1, 0).toISOString(), AHORA)).toBe('Hoy')
    expect(etiquetaDia(new Date(2026, 10, 21, 23, 59).toISOString(), AHORA)).toBe('Ayer')
    expect(etiquetaDia(new Date(2026, 10, 3, 12, 0).toISOString(), AHORA)).toMatch(/^3 de noviembre$/)
    expect(etiquetaDia(new Date(2025, 11, 31, 12, 0).toISOString(), AHORA)).toMatch(/^31 de diciembre de 2025$/)
  })
})

describe('agruparPorDia', () => {
  it('agrupa mensajes consecutivos del mismo día y conserva el orden', () => {
    const grupos = agruparPorDia(
      [m('1', 'a', 2026, 10, 20, 10, 0), m('2', 'b', 2026, 10, 20, 23, 0), m('3', 'a', 2026, 10, 22, 9, 0)],
      AHORA
    )
    expect(grupos).toHaveLength(2)
    expect(grupos[0].etiqueta).toBe('20 de noviembre')
    expect(grupos[0].mensajes.map((x) => x.id)).toEqual(['1', '2'])
    expect(grupos[1].etiqueta).toBe('Hoy')
    expect(grupos[1].mensajes.map((x) => x.id)).toEqual(['3'])
  })

  it('sin mensajes devuelve una lista vacía', () => {
    expect(agruparPorDia([], AHORA)).toEqual([])
  })
})

describe('horaMensaje y fechaLista', () => {
  it('hora de 24 h con ceros', () => {
    expect(horaMensaje(new Date(2026, 10, 22, 9, 5).toISOString())).toBe('09:05')
  })
  it('la lista muestra la hora si es de hoy, Ayer, o día y mes', () => {
    expect(fechaLista(new Date(2026, 10, 22, 8, 30).toISOString(), AHORA)).toBe('08:30')
    expect(fechaLista(new Date(2026, 10, 21, 8, 30).toISOString(), AHORA)).toBe('Ayer')
    expect(fechaLista(new Date(2026, 9, 5, 8, 30).toISOString(), AHORA)).toBe('5/10')
    expect(fechaLista(null, AHORA)).toBe('')
  })
})

describe('vistaPreviaLista', () => {
  it('antepone "Vos: " a lo último que escribí yo', () => {
    expect(vistaPreviaLista({ autorId: 'yo', texto: 'hola' }, 'yo')).toBe('Vos: hola')
    expect(vistaPreviaLista({ autorId: 'otro', texto: 'hola' }, 'yo')).toBe('hola')
    expect(vistaPreviaLista(null, 'yo')).toBe('')
  })
})

describe('etiquetaNoLeidos y textoContador', () => {
  it('singular, plural y tope visual 9+', () => {
    expect(etiquetaNoLeidos(0)).toBe('Mensajes')
    expect(etiquetaNoLeidos(1)).toBe('Mensajes, 1 mensaje sin leer')
    expect(etiquetaNoLeidos(3)).toBe('Mensajes, 3 mensajes sin leer')
    expect(textoContador(3)).toBe('3')
    expect(textoContador(10)).toBe('9+')
  })
  it('el contador del compositor aparece cerca del límite', () => {
    expect(MAX_MENSAJE).toBe(1000)
  })
})

describe('vistaPreviaLista con mensaje eliminado', () => {
  it('muestra la lápida sin texto, distinta para el autor y para el otro', () => {
    expect(vistaPreviaLista({ autorId: 'b', texto: null, eliminado: true }, 'yo')).toBe('Se eliminó este mensaje')
    expect(vistaPreviaLista({ autorId: 'yo', texto: null, eliminado: true }, 'yo')).toBe('Eliminaste este mensaje')
  })

  it('sin vista previa devuelve vacío y un mensaje normal no cambia', () => {
    expect(vistaPreviaLista(null, 'yo')).toBe('')
    expect(vistaPreviaLista({ autorId: 'yo', texto: 'hola', eliminado: false }, 'yo')).toBe('Vos: hola')
  })
})

describe('vistaPreviaLista con evento compartido', () => {
  it('dice quién lo compartió y nunca muestra el título ni el texto', () => {
    expect(vistaPreviaLista({ autorId: 'b', texto: null, tipo: 'EVENTO' }, 'yo')).toBe('Te compartió un evento')
    expect(vistaPreviaLista({ autorId: 'yo', texto: null, tipo: 'EVENTO' }, 'yo')).toBe('Vos: Compartiste un evento')
    expect(vistaPreviaLista({ autorId: 'b', texto: 'Neon Nights', tipo: 'EVENTO' }, 'yo')).toBe('Te compartió un evento')
  })

  it('la lápida tiene prioridad sobre el tipo y un texto sin tipo sigue igual', () => {
    expect(vistaPreviaLista({ autorId: 'b', texto: null, tipo: 'EVENTO', eliminado: true }, 'yo')).toBe('Se eliminó este mensaje')
    expect(vistaPreviaLista({ autorId: 'b', texto: 'hola', tipo: 'TEXTO' }, 'yo')).toBe('hola')
  })
})

describe('esEventoCompartido', () => {
  it('es verdadero solo para una vista previa de tipo EVENTO no eliminada', () => {
    expect(esEventoCompartido({ tipo: 'EVENTO' })).toBe(true)
    expect(esEventoCompartido({ tipo: 'EVENTO', eliminado: true })).toBe(false)
    expect(esEventoCompartido({ tipo: 'TEXTO' })).toBe(false)
    expect(esEventoCompartido(null)).toBe(false)
  })
})

describe('vistaPreviaLista con lugar y perfil compartidos', () => {
  it('dice quién compartió un lugar o un perfil y nunca muestra el nombre ni el texto', () => {
    expect(vistaPreviaLista({ autorId: 'b', texto: null, tipo: 'LUGAR' }, 'yo')).toBe('Te compartió un lugar')
    expect(vistaPreviaLista({ autorId: 'yo', texto: null, tipo: 'LUGAR' }, 'yo')).toBe('Vos: Compartiste un lugar')
    expect(vistaPreviaLista({ autorId: 'b', texto: null, tipo: 'PERFIL' }, 'yo')).toBe('Te compartió un perfil')
    expect(vistaPreviaLista({ autorId: 'yo', texto: null, tipo: 'PERFIL' }, 'yo')).toBe('Vos: Compartiste un perfil')
    expect(vistaPreviaLista({ autorId: 'b', texto: 'Club Vértigo', tipo: 'LUGAR' }, 'yo')).toBe('Te compartió un lugar')
  })

  it('la lápida tiene prioridad sobre el tipo', () => {
    expect(vistaPreviaLista({ autorId: 'b', texto: null, tipo: 'PERFIL', eliminado: true }, 'yo')).toBe('Se eliminó este mensaje')
    expect(vistaPreviaLista({ autorId: 'yo', texto: null, tipo: 'LUGAR', eliminado: true }, 'yo')).toBe('Eliminaste este mensaje')
  })
})

describe('iconoCompartido', () => {
  it('da el ícono del tipo compartido y nada para texto, lápidas o sin vista previa', () => {
    expect(iconoCompartido({ tipo: 'EVENTO' })).toBe('asistire')
    expect(iconoCompartido({ tipo: 'LUGAR' })).toBe('edificio')
    expect(iconoCompartido({ tipo: 'PERFIL' })).toBe('usuario')
    expect(iconoCompartido({ tipo: 'LUGAR', eliminado: true })).toBeNull()
    expect(iconoCompartido({ tipo: 'TEXTO' })).toBeNull()
    expect(iconoCompartido(null)).toBeNull()
  })
})
