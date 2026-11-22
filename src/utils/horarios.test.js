import { describe, it, expect } from 'vitest'
import { horarioDeHoy, textoHorario } from './horarios'

const horarios = [
  { dia: 'Jueves', apertura: '22:00', cierre: '04:00' },
  { dia: 'Viernes', apertura: '23:00', cierre: '05:00' },
  { dia: 'Sábado', apertura: '23:00', cierre: '06:00' },
  { dia: 'Miércoles', apertura: '20:00', cierre: '23:00' },
]

describe('horarioDeHoy', () => {
  it('devuelve la fila del día de hoy (sábado)', () => {
    expect(horarioDeHoy(horarios, new Date(2026, 10, 21, 12, 0))).toEqual(horarios[2]) // sábado 21/11/2026
  })

  it('ignora tildes y mayúsculas del nombre del día', () => {
    const lista = [{ dia: 'SABADO', apertura: '10:00', cierre: '12:00' }, { dia: 'miercoles', apertura: '8:00', cierre: '9:00' }]
    expect(horarioDeHoy(lista, new Date(2026, 10, 21))).toEqual(lista[0])
    expect(horarioDeHoy(lista, new Date(2026, 10, 18))).toEqual(lista[1]) // miércoles
  })

  it('null si hoy no abre, la lista falta o está vacía', () => {
    expect(horarioDeHoy(horarios, new Date(2026, 10, 22))).toBeNull() // domingo
    expect(horarioDeHoy([], new Date(2026, 10, 21))).toBeNull()
    expect(horarioDeHoy(undefined, new Date(2026, 10, 21))).toBeNull()
  })
})

describe('textoHorario', () => {
  it('muestra apertura y cierre con raya', () => {
    expect(textoHorario(horarios[2])).toBe('23:00 – 06:00')
  })

  it('con un solo extremo o ninguno, lo que haya', () => {
    expect(textoHorario({ dia: 'Lunes', apertura: '10:00' })).toBe('desde las 10:00')
    expect(textoHorario({ dia: 'Lunes' })).toBe('')
    expect(textoHorario(null)).toBe('')
  })
})
