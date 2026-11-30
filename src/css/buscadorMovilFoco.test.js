// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const base = readFileSync(fileURLToPath(new URL('.', import.meta.url)) + 'base.css', 'utf8')

describe('foco del buscador en línea (header móvil)', () => {
  it('el anillo verde solo existe en escritorio con puntero fino', () => {
    const bloque = base.match(/@media \(([^{]*)\) \{\s*\.ui-buscador--linea:has\(input:focus-visible\)[^}]*\}/)
    expect(bloque).not.toBeNull()
    expect(bloque[1]).toContain('min-width: 768px')
    expect(bloque[1]).toContain('pointer: fine')
  })

  it('fuera de esa consulta, foco y foco-visible usan filo de vidrio sin outline', () => {
    const fuera = base.replace(/@media[^{]*\{[\s\S]*?\n\}/g, '')
    expect(fuera).toMatch(/\.ui-buscador--linea:focus-within[^{]*\{\s*outline: none;\s*border-color: var\(--borde-menu\)/)
    expect(fuera).not.toMatch(/\.ui-buscador--linea[^{]*\{[^}]*--foco/)
  })
})
