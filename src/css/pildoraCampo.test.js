import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(fileURLToPath(import.meta.url), '..', 'paginas', 'panelComentarios.css'), 'utf8')
const SALTO = String.fromCharCode(10)

/** Cuerpo de la regla cuyo selector es exactamente `selector` (sin llaves anidadas dentro). */
function regla(selector) {
  const inicio = css.indexOf(SALTO + selector + ' {')
  if (inicio < 0) return null
  const abre = css.indexOf('{', inicio)
  return css.slice(abre + 1, css.indexOf('}', abre))
}

describe('campo en píldora de los comentarios: el foco se muestra una sola vez, en la píldora', () => {
  it('el campo interior no tiene borde, fondo ni apariencia nativa', () => {
    const r = regla('.perfil-panel__input')
    expect(r).toMatch(/border:\s*0/)
    expect(r).toMatch(/background:\s*(none|transparent)/)
    expect(r).toMatch(/appearance:\s*none/)
    expect(r).toMatch(/box-shadow:\s*none/)
  })

  it('el foco-visible global (anillo verde) se anula sobre el campo interior', () => {
    const r = regla('.perfil-panel__input:focus, .perfil-panel__input:focus-visible')
    expect(r).not.toBeNull()
    expect(r).toMatch(/outline:\s*2px solid transparent/)
    expect(r).not.toMatch(/--foco|--verde/)
  })

  it('la píldora marca el foco con un filo de vidrio más fuerte, sin verde', () => {
    const r = regla('.perfil-panel__pildora:focus-within')
    expect(r).toMatch(/border-color:\s*var\(--borde-menu\)/)
    expect(r).not.toMatch(/--verde|--foco/)
  })

  it('el anillo de teclado va en la píldora y solo con puntero fino', () => {
    const consulta = '@media (min-width: 768px) and (hover: hover) and (pointer: fine) {'
    const inicio = css.indexOf(consulta)
    expect(inicio).toBeGreaterThan(-1)
    const bloque = css.slice(inicio, css.indexOf(SALTO + '}', inicio))
    expect(bloque).toMatch(/\.perfil-panel__pildora:has\(\.perfil-panel__input:focus-visible\)/)
    expect(bloque).toMatch(/outline:\s*2px solid var\(--foco\)/)
    expect(regla('.perfil-panel__input:focus, .perfil-panel__input:focus-visible')).not.toMatch(/--foco/)
  })
})
