import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(fileURLToPath(import.meta.url), '..', 'campoPildora.css'), 'utf8')

describe('campo en pildora: el foco no usa el anillo verde y el texto es de 16 px en tactil', () => {
  it('no hay outline de foco verde en la pildora ni en el campo', () => {
    expect(css).not.toMatch(/outline:\s*2px solid var\(--(foco|verde)\)/)
  })
  it('el foco aclara el borde de la pildora', () => {
    expect(css).toMatch(/\.ui-pildora-campo:focus-within \{[^}]*border-color:/)
  })
  it('en tactil el campo sube a 16 px (evita el zoom de iOS)', () => {
    const bloque = css.slice(css.indexOf('@media (hover: none)'))
    expect(bloque).toMatch(/font-size:\s*16px/)
  })
})
