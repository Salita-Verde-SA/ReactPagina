import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const css = readFileSync('src/css/paginas/chat.css', 'utf8')
const regla = (selector) => {
  const inicio = css.indexOf(`${selector} {`)
  return inicio < 0 ? '' : css.slice(inicio, css.indexOf('}', inicio) + 1)
}

describe('casilla de elección del chat (diseño propio, sin casilla nativa blanca)', () => {
  const base = regla('.chat-grupo-eleccion__casilla')
  it('oculta la apariencia nativa y dibuja un cuadrado redondeado de 22 px con tokens', () => {
    expect(base).toMatch(/appearance:\s*none/)
    expect(base).toMatch(/width:\s*22px/)
    expect(base).toMatch(/height:\s*22px/)
    expect(base).toMatch(/border-radius:\s*var\(--radio-foto\)/)
    expect(base).toMatch(/border:[^;]*var\(--borde-vidrio\)/)
    expect(base).not.toMatch(/accent-color/)
    expect(base).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb/)
  })
  it('marcada se rellena de verde con la marca en tinta oscura', () => {
    const marcada = regla('.chat-grupo-eleccion__casilla:checked')
    expect(marcada).toMatch(/background:[^;]*var\(--verde\)/)
    expect(css).toMatch(/\.chat-grupo-eleccion__casilla:checked::after/)
    expect(regla('.chat-grupo-eleccion__casilla:checked::after')).toMatch(/var\(--verde-tinta\)/)
  })
  it('tiene anillo de foco visible', () => {
    expect(regla('.chat-grupo-eleccion__casilla:focus-visible')).toMatch(/outline:\s*2px solid var\(--foco\)/)
  })
})
