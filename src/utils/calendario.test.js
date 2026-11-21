import { describe, it, expect } from 'vitest'
import {
  anadirDias,
  anadirMeses,
  enRango,
  esDeshabilitado,
  etiquetaDia,
  etiquetaMes,
  matrizMes,
  moverFoco,
  seleccionarDia,
} from './calendario'

describe('matrizMes (lunes primero)', () => {
  it('diciembre de 2026 empieza un martes: la primera fila arranca con el lunes 30/11', () => {
    const semanas = matrizMes(2026, 11)
    expect(semanas[0][0]).toMatchObject({ iso: '2026-11-30', fueraDelMes: true })
    expect(semanas[0][1]).toMatchObject({ iso: '2026-12-01', dia: 1, fueraDelMes: false })
    expect(semanas.every((s) => s.length === 7)).toBe(true)
  })

  it('un mes que empieza lunes no tiene días previos (junio de 2026)', () => {
    const semanas = matrizMes(2026, 5)
    expect(semanas[0][0]).toMatchObject({ iso: '2026-06-01', fueraDelMes: false })
  })

  it('un mes que empieza domingo arrastra seis días del anterior (febrero de 2026)', () => {
    const semanas = matrizMes(2026, 1)
    expect(semanas[0][6]).toMatchObject({ iso: '2026-02-01', fueraDelMes: false })
    expect(semanas[0].slice(0, 6).every((d) => d.fueraDelMes)).toBe(true)
  })

  it('siempre cubre el mes completo y termina en domingo; febrero bisiesto tiene 29 días', () => {
    const semanas = matrizMes(2028, 1)
    const delMes = semanas.flat().filter((d) => !d.fueraDelMes)
    expect(delMes).toHaveLength(29)
    expect(semanas.at(-1)[6].iso >= '2028-02-29').toBe(true)
  })
})

describe('etiquetas', () => {
  it('día accesible en español', () => {
    expect(etiquetaDia('2026-12-05')).toBe('sábado 5 de diciembre')
    expect(etiquetaDia('2026-12-06')).toBe('domingo 6 de diciembre')
  })
  it('mes y año', () => {
    expect(etiquetaMes(2026, 11)).toBe('diciembre de 2026')
  })
})

describe('seleccionarDia (máquina de estados del rango)', () => {
  it('sin nada: el primer clic fija el inicio', () => {
    expect(seleccionarDia({}, '2026-12-05')).toEqual({ desde: '2026-12-05', hasta: undefined })
  })
  it('con inicio: un clic posterior fija el fin', () => {
    expect(seleccionarDia({ desde: '2026-12-05' }, '2026-12-09')).toEqual({ desde: '2026-12-05', hasta: '2026-12-09' })
  })
  it('con inicio: el mismo día es un rango de un día', () => {
    expect(seleccionarDia({ desde: '2026-12-05' }, '2026-12-05')).toEqual({ desde: '2026-12-05', hasta: '2026-12-05' })
  })
  it('con inicio: un clic anterior intercambia (el clic pasa a ser el inicio)', () => {
    expect(seleccionarDia({ desde: '2026-12-05' }, '2026-12-01')).toEqual({ desde: '2026-12-01', hasta: '2026-12-05' })
  })
  it('con rango completo: un clic reinicia con ese día como inicio', () => {
    expect(seleccionarDia({ desde: '2026-12-05', hasta: '2026-12-09' }, '2026-12-20')).toEqual({ desde: '2026-12-20', hasta: undefined })
  })
  it('solo con fin (URL con hasta): el clic se trata como inicio nuevo', () => {
    expect(seleccionarDia({ hasta: '2026-12-09' }, '2026-12-03')).toEqual({ desde: '2026-12-03', hasta: undefined })
  })
})

describe('enRango', () => {
  const r = { desde: '2026-12-05', hasta: '2026-12-09' }
  it('distingue inicio, fin y medio', () => {
    expect(enRango('2026-12-05', r)).toBe('inicio')
    expect(enRango('2026-12-09', r)).toBe('fin')
    expect(enRango('2026-12-07', r)).toBe('medio')
    expect(enRango('2026-12-10', r)).toBeNull()
    expect(enRango('2026-12-04', r)).toBeNull()
  })
  it('un rango de un día es "unico"; solo inicio también', () => {
    expect(enRango('2026-12-05', { desde: '2026-12-05', hasta: '2026-12-05' })).toBe('unico')
    expect(enRango('2026-12-05', { desde: '2026-12-05' })).toBe('unico')
    expect(enRango('2026-12-06', { desde: '2026-12-05' })).toBeNull()
  })
})

describe('esDeshabilitado', () => {
  it('antes del mínimo y después del máximo', () => {
    expect(esDeshabilitado('2026-11-20', { min: '2026-11-21' })).toBe(true)
    expect(esDeshabilitado('2026-11-21', { min: '2026-11-21' })).toBe(false)
    expect(esDeshabilitado('2027-01-01', { max: '2026-12-31' })).toBe(true)
    expect(esDeshabilitado('2026-11-20', {})).toBe(false)
  })
})

describe('aritmética de fechas', () => {
  it('suma días cruzando mes y año', () => {
    expect(anadirDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(anadirDias('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('suma meses acotando el día (31/01 + 1 mes = 28/02)', () => {
    expect(anadirMeses('2026-01-31', 1)).toBe('2026-02-28')
    expect(anadirMeses('2026-01-15', -1)).toBe('2025-12-15')
  })
})

describe('moverFoco (teclado)', () => {
  it('flechas mueven por día y por semana', () => {
    expect(moverFoco('2026-12-10', 'ArrowRight')).toBe('2026-12-11')
    expect(moverFoco('2026-12-10', 'ArrowLeft')).toBe('2026-12-09')
    expect(moverFoco('2026-12-10', 'ArrowDown')).toBe('2026-12-17')
    expect(moverFoco('2026-12-10', 'ArrowUp')).toBe('2026-12-03')
  })
  it('Inicio y Fin van al lunes y domingo de la semana', () => {
    expect(moverFoco('2026-12-10', 'Home')).toBe('2026-12-07')
    expect(moverFoco('2026-12-10', 'End')).toBe('2026-12-13')
  })
  it('RePág y AvPág cambian de mes', () => {
    expect(moverFoco('2026-12-10', 'PageDown')).toBe('2027-01-10')
    expect(moverFoco('2026-12-10', 'PageUp')).toBe('2026-11-10')
  })
  it('respeta el mínimo: no sale de los días habilitados', () => {
    expect(moverFoco('2026-11-21', 'ArrowLeft', { min: '2026-11-21' })).toBe('2026-11-21')
    expect(moverFoco('2026-11-25', 'PageUp', { min: '2026-11-21' })).toBe('2026-11-21')
    expect(moverFoco('2026-12-30', 'ArrowRight', { max: '2026-12-31' })).toBe('2026-12-31')
  })
  it('una tecla ajena devuelve null', () => {
    expect(moverFoco('2026-12-10', 'a')).toBeNull()
  })
})
