import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const base = join(fileURLToPath(import.meta.url), '..', 'paginas')
const albumes = readFileSync(join(base, 'albumes.css'), 'utf8')
const perfil = readFileSync(join(base, 'perfil.css'), 'utf8')

const zeta = (css, selector) => {
  const i = css.indexOf(`\n${selector} {`)
  if (i < 0) return null
  const cuerpo = css.slice(css.indexOf('{', i), css.indexOf('}', i))
  const m = /z-index:\s*(\d+)/.exec(cuerpo)
  return m ? Number(m[1]) : null
}

describe('capas de la pila de un álbum', () => {
  it('el menú "•••" del dueño queda por encima de las tarjetas, el chip y el trazo (si no, no se puede tocar)', () => {
    const menu = zeta(albumes, '.perfil-album__menu')
    const chip = zeta(albumes, '.perfil-album__chip')
    expect(menu).not.toBeNull()
    expect(menu).toBeGreaterThan(chip)
    expect(menu).toBeGreaterThan(20) // el trazo verde es z-index 20 en perfil.css
    expect(perfil).toMatch(/\.perfil-album__trazo \{[^}]*z-index: 20/)
  })
})

describe('cabecera propia de la Fototeca en pantallas angostas', () => {
  it('el título y las acciones pueden bajar de renglón (la página no desborda a 360 px)', () => {
    expect(albumes).toMatch(/\.perfil-fototeca \.ui-seccion-cabecera \{[^}]*flex-wrap: wrap/)
    expect(albumes).toMatch(/\.perfil-fototeca__acciones \{[^}]*flex-wrap: wrap/)
  })
})
