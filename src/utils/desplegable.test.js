import { describe, it, expect } from 'vitest'
import { normalizar, filtrarOpciones, moverIndice, indicePorLetra, calcularPosicion, calcularPosicionLateral } from './desplegable'

const opciones = [
  { id: 'CAPITAL', nombre: 'Capital' },
  { id: 'LUJAN', nombre: 'Luján de Cuyo' },
  { id: 'MAIPU', nombre: 'Maipú' },
  { id: 'MALARGUE', nombre: 'Malargüe' },
]

describe('normalizar', () => {
  it('quita tildes, diéresis y mayúsculas', () => {
    expect(normalizar('Luján')).toBe('lujan')
    expect(normalizar('MALARGÜE')).toBe('malargue')
  })
  it('tolera valores vacíos', () => {
    expect(normalizar('')).toBe('')
    expect(normalizar(undefined)).toBe('')
  })
})

describe('filtrarOpciones', () => {
  it('sin consulta devuelve todas', () => {
    expect(filtrarOpciones(opciones, '  ')).toHaveLength(4)
  })
  it('ignora tildes y mayúsculas en ambos lados', () => {
    expect(filtrarOpciones(opciones, 'lujan').map((o) => o.id)).toEqual(['LUJAN'])
    expect(filtrarOpciones(opciones, 'MAIPÚ').map((o) => o.id)).toEqual(['MAIPU'])
  })
  it('coincide en cualquier parte del nombre', () => {
    expect(filtrarOpciones(opciones, 'ma').map((o) => o.id)).toEqual(['MAIPU', 'MALARGUE'])
    expect(filtrarOpciones(opciones, 'de cu').map((o) => o.id)).toEqual(['LUJAN'])
  })
  it('sin coincidencias devuelve vacío', () => {
    expect(filtrarOpciones(opciones, 'zzz')).toEqual([])
  })
})

describe('moverIndice', () => {
  it('avanza y retrocede', () => {
    expect(moverIndice(0, 1, 4)).toBe(1)
    expect(moverIndice(2, -1, 4)).toBe(1)
  })
  it('se detiene en los extremos', () => {
    expect(moverIndice(3, 1, 4)).toBe(3)
    expect(moverIndice(0, -1, 4)).toBe(0)
  })
  it('desde ningún activo (-1) baja a la primera y sube a la última', () => {
    expect(moverIndice(-1, 1, 4)).toBe(0)
    expect(moverIndice(-1, -1, 4)).toBe(3)
  })
  it('sin opciones devuelve -1', () => {
    expect(moverIndice(0, 1, 0)).toBe(-1)
  })
})

describe('indicePorLetra', () => {
  it('encuentra la siguiente opción que empieza con la letra, sin tildes', () => {
    expect(indicePorLetra(opciones, 'm', -1)).toBe(2)
    expect(indicePorLetra(opciones, 'l', -1)).toBe(1)
  })
  it('repetir la letra avanza cíclicamente', () => {
    expect(indicePorLetra(opciones, 'm', 2)).toBe(3)
    expect(indicePorLetra(opciones, 'm', 3)).toBe(2)
  })
  it('sin coincidencias devuelve -1', () => {
    expect(indicePorLetra(opciones, 'z', 0)).toBe(-1)
  })
})

describe('calcularPosicion', () => {
  const vista = { ancho: 1280, alto: 800 }
  it('abre debajo del ancla con ancho mínimo igual al del ancla', () => {
    const p = calcularPosicion({ top: 10, bottom: 48, left: 400, right: 560, width: 160 }, { alto: 300, ancho: 200 }, vista)
    expect(p).toMatchObject({ top: 56, left: 400, minWidth: 160, arriba: false })
    expect(p.maxHeight).toBeGreaterThan(0)
  })
  it('se acota a la altura disponible y hace scroll interno', () => {
    const p = calcularPosicion({ top: 10, bottom: 48, left: 400, right: 560, width: 160 }, { alto: 2000, ancho: 200 }, vista)
    expect(p.maxHeight).toBeLessThanOrEqual(800 - 56 - 8)
  })
  it('se voltea hacia arriba si abajo no entra y arriba hay más lugar', () => {
    const p = calcularPosicion({ top: 700, bottom: 738, left: 100, right: 260, width: 160 }, { alto: 400, ancho: 200 }, vista)
    expect(p.arriba).toBe(true)
    expect(p.bottom).toBe(800 - 700 + 8)
  })
  it('no se sale por la derecha del viewport', () => {
    const p = calcularPosicion({ top: 10, bottom: 48, left: 1200, right: 1270, width: 70 }, { alto: 200, ancho: 240 }, vista)
    expect(p.left + 240).toBeLessThanOrEqual(1280 - 8)
  })
  it('no se sale por la izquierda', () => {
    const p = calcularPosicion({ top: 10, bottom: 48, left: -20, right: 40, width: 60 }, { alto: 200, ancho: 240 }, { ancho: 390, alto: 800 })
    expect(p.left).toBeGreaterThanOrEqual(8)
  })
})

describe('calcularPosicionLateral', () => {
  const vista = { ancho: 1280, alto: 800 }
  it('prefiere la derecha del panel, alineada arriba, con 8px de separación', () => {
    const p = calcularPosicionLateral({ top: 66, left: 100, right: 340 }, { ancho: 220 }, vista)
    expect(p).toEqual({ left: 348, top: 66, lado: 'derecha' })
  })
  it('si no entra a la derecha, abre a la izquierda', () => {
    const p = calcularPosicionLateral({ top: 66, left: 900, right: 1140 }, { ancho: 220 }, { ancho: 1280, alto: 800 })
    expect(p).toEqual({ left: 900 - 8 - 220, top: 66, lado: 'izquierda' })
  })
  it('respeta el margen de 8px con el borde derecho (justo entra)', () => {
    const p = calcularPosicionLateral({ top: 0, left: 0, right: 1280 - 8 - 8 - 220 }, { ancho: 220 }, vista)
    expect(p.lado).toBe('derecha')
    expect(p.left + 220).toBe(1280 - 8)
  })
  it('si tampoco entra a la izquierda, se pega al margen izquierdo', () => {
    const p = calcularPosicionLateral({ top: 5, left: 100, right: 300 }, { ancho: 220 }, { ancho: 400, alto: 800 })
    expect(p.lado).toBe('izquierda')
    expect(p.left).toBe(8)
  })
})
