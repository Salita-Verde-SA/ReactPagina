import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const css = readFileSync('src/css/ui/filtrosMovil.css', 'utf8')

describe('hoja de filtros en pantallas de 360 px', () => {
  it('achica la etiqueta de los tiles para que "Degustaciones" no se parta a mitad de palabra', () => {
    const m = css.match(/@media \(max-width: 399px\) \{[^}]*\.ui-hoja \.ui-tile \{\s*font-size:\s*(\d+)px/)
    expect(m).not.toBeNull()
    expect(Number(m[1])).toBeLessThan(12)
    expect(css).toMatch(/word-break:\s*keep-all/)
  })
})
