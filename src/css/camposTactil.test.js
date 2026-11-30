import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const css = readFileSync('src/css/base.css', 'utf8')

describe('campos en táctil (iOS no hace zoom al enfocar)', () => {
  const inicio = css.indexOf('@media (max-width: 767px), (pointer: coarse)')
  const bloque = inicio < 0 ? '' : css.slice(inicio, css.indexOf('\n}\n', inicio) + 3)

  it('existe un bloque global para pantallas angostas o táctiles', () => {
    expect(inicio).toBeGreaterThan(-1)
  })
  it('fuerza 16 px en inputs de texto, textarea y select', () => {
    expect(bloque).toMatch(/textarea/)
    expect(bloque).toMatch(/select/)
    expect(bloque).toMatch(/font-size:\s*16px\s*!important/)
  })
  it('no toca casillas, radios, rangos ni archivos', () => {
    for (const t of ['checkbox', 'radio', 'range', 'file']) {
      expect(bloque).toContain(`:not([type="${t}"])`)
    }
  })
})
