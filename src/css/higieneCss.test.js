// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative, sep } from 'node:path'
import { coloresLiterales, tieneRoot, tieneOutlineNulo, tieneSelectorClaro } from '../utils/higieneCss'

// Todos los .css de src/css (la migración terminó: ya no hay hojas fuera de esta lista).
const ARCHIVOS_MIGRADOS = ['tokens.css', 'base.css', 'ui/*', 'shell/*', 'paginas/*']
// Archivos donde está permitido lo que la regla prohíbe en el resto.
const EXENTO_COLOR = ['tokens.css']
const EXENTO_ROOT = ['tokens.css']
const EXENTO_OUTLINE = ['base.css']
const EXENTO_CLARO = ['tokens.css']
const REGLA_CLARO_ACTIVA = true

const raiz = fileURLToPath(new URL('.', import.meta.url))

function listar(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre)
    return statSync(ruta).isDirectory() ? listar(ruta) : ruta.endsWith('.css') ? [ruta] : []
  })
}

const rel = (ruta) => relative(raiz, ruta).split(sep).join('/')
const coincide = (archivo, patron) => (patron.endsWith('/*') ? archivo.startsWith(patron.slice(0, -1)) : archivo === patron)
const migrados = listar(raiz).map((r) => [rel(r), r]).filter(([a]) => ARCHIVOS_MIGRADOS.some((p) => coincide(a, p)))

describe('funciones de higiene', () => {
  it('detecta colores literales en valores, no en selectores', () => {
    expect(coloresLiterales('.a { color: #777; }')).toEqual(['#777'])
    expect(coloresLiterales('.a { background: rgba(0,0,0,.5); border-color: white; }')).toEqual(['rgba(', 'white'])
    expect(coloresLiterales('#abc .b { color: var(--tinta); fill: currentColor; background: transparent; }')).toEqual([])
    expect(coloresLiterales('/* #fff */ .a { margin: 0 }')).toEqual([])
  })
  it('detecta :root, outline nulo y selectores .claro', () => {
    expect(tieneRoot(':root { --a: 1 }')).toBe(true)
    expect(tieneRoot('.a { color: var(--a) }')).toBe(false)
    expect(tieneOutlineNulo('.a:focus { outline: none; }')).toBe(true)
    expect(tieneOutlineNulo('.a:focus { outline: 0 }')).toBe(true)
    expect(tieneOutlineNulo('.a:focus { outline: 2px solid var(--foco); }')).toBe(false)
    expect(tieneSelectorClaro('body.claro .a { color: red }')).toBe(true)
    expect(tieneSelectorClaro('.a { color: var(--tinta) }')).toBe(false)
  })
})

describe('higiene del CSS migrado', () => {
  it('hay archivos migrados que revisar', () => {
    expect(migrados.length).toBeGreaterThan(0)
  })
  it.each(migrados)('%s: sin colores literales fuera de tokens.css', (archivo, ruta) => {
    if (EXENTO_COLOR.includes(archivo)) return
    expect(coloresLiterales(readFileSync(ruta, 'utf8'))).toEqual([])
  })
  it.each(migrados)('%s: sin :root fuera de tokens.css', (archivo, ruta) => {
    if (EXENTO_ROOT.includes(archivo)) return
    expect(tieneRoot(readFileSync(ruta, 'utf8'))).toBe(false)
  })
  it.each(migrados)('%s: sin outline none|0 fuera de base.css', (archivo, ruta) => {
    if (EXENTO_OUTLINE.includes(archivo)) return
    expect(tieneOutlineNulo(readFileSync(ruta, 'utf8'))).toBe(false)
  })
  it.each(migrados)('%s: sin selectores .claro fuera de tokens.css', (archivo, ruta) => {
    if (!REGLA_CLARO_ACTIVA || EXENTO_CLARO.includes(archivo)) return
    expect(tieneSelectorClaro(readFileSync(ruta, 'utf8'))).toBe(false)
  })
})

describe('cobertura de la lista migrada', () => {
  it('no queda ninguna hoja CSS fuera de ARCHIVOS_MIGRADOS', () => {
    const todos = listar(raiz).map(rel)
    expect(todos.filter((a) => !ARCHIVOS_MIGRADOS.some((p) => coincide(a, p)))).toEqual([])
  })
})
