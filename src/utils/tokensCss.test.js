import { describe, it, expect } from 'vitest'
import { leerTokens } from './tokensCss'

const CSS = `
/* comentario --falso: #000; */
:root { --a: #111; --b: var(--a); --c: var(--b); --sombra: 1px 2px var(--a); }
body.claro { --a: #eee; --extra: 4px; }
`

describe('leerTokens', () => {
  it('extrae las propiedades de un selector', () => {
    const t = leerTokens(CSS, ':root')
    expect(t['--a']).toBe('#111')
    expect(t['--extra']).toBeUndefined()
    expect(t['--falso']).toBeUndefined()
  })
  it('resuelve var() encadenado y dentro de valores compuestos', () => {
    const t = leerTokens(CSS, ':root')
    expect(t['--c']).toBe('#111')
    expect(t['--sombra']).toBe('1px 2px #111')
  })
  it('un selector hereda lo no redefinido de :root solo si se pide con base', () => {
    const claro = leerTokens(CSS, 'body.claro', ':root')
    expect(claro['--a']).toBe('#eee')
    expect(claro['--b']).toBe('#eee')
    expect(claro['--extra']).toBe('4px')
  })
  it('falla con mensaje claro ante una referencia inexistente', () => {
    expect(() => leerTokens(':root { --x: var(--nada); }', ':root')).toThrow(/--nada/)
  })
  it('falla ante una referencia circular', () => {
    expect(() => leerTokens(':root { --x: var(--y); --y: var(--x); }', ':root')).toThrow(/circular/i)
  })
  it('soporta fallback en var()', () => {
    expect(leerTokens(':root { --x: var(--nada, 3px); }', ':root')['--x']).toBe('3px')
  })
})
