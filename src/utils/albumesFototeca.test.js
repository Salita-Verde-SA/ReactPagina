import { describe, expect, it } from 'vitest'
import { fechaCorta, lugaresLibres, tituloAlbum, ESTADOS_AVISO } from './albumesFototeca'

describe('tituloAlbum', () => {
  it('usa el título del álbum o, sin él, el de la salida', () => {
    expect(tituloAlbum({ titulo: 'Verano' })).toBe('Verano')
    expect(tituloAlbum({ titulo: null, salida: { titulo: 'Noche de rock' } })).toBe('Noche de rock')
    expect(tituloAlbum({ titulo: '  ', salida: null })).toBe('Álbum')
    expect(tituloAlbum(null)).toBe('Álbum')
  })
})

describe('fechaCorta', () => {
  it('formatea día y mes en español sin depender del huso ni de hoy', () => {
    expect(fechaCorta('2026-11-20')).toBe('20 nov')
    expect(fechaCorta('2026-01-05')).toBe('5 ene')
    expect(fechaCorta('2026-12-31')).toBe('31 dic')
  })
  it('acepta una fecha con hora y devuelve vacío si no hay o es inválida', () => {
    expect(fechaCorta('2026-03-09T22:00:00')).toBe('9 mar')
    expect(fechaCorta(null)).toBe('')
    expect(fechaCorta('nada')).toBe('')
  })
})

describe('lugaresLibres', () => {
  it('es el menor entre lo que queda en el álbum y en la Fototeca', () => {
    expect(lugaresLibres({ cantidadAlbum: 28, cantidadTotal: 40, maximoPorAlbum: 30, maximo: 200 })).toBe(2)
    expect(lugaresLibres({ cantidadAlbum: 0, cantidadTotal: 199, maximoPorAlbum: 30, maximo: 200 })).toBe(1)
    expect(lugaresLibres({ cantidadAlbum: 30, cantidadTotal: 30, maximoPorAlbum: 30, maximo: 200 })).toBe(0)
    expect(lugaresLibres({ cantidadAlbum: 0, cantidadTotal: 250, maximoPorAlbum: 30, maximo: 200 })).toBe(0)
  })
})

describe('ESTADOS_AVISO', () => {
  it('solo avisa los estados que esconden el álbum a otras personas', () => {
    expect(ESTADOS_AVISO.VISIBLE).toBeUndefined()
    expect(ESTADOS_AVISO.OCULTO_POR_ASISTENCIA).toBeTruthy()
    expect(ESTADOS_AVISO.SIN_ASISTENCIA).toBeTruthy()
    expect(ESTADOS_AVISO.SALIDA_NO_DISPONIBLE).toBeUndefined()
  })
})
