// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const css = readFileSync(fileURLToPath(new URL('./ui/personalizacion.css', import.meta.url)), 'utf8')

describe('"•••" de la tarjeta de evento sobre la foto', () => {
  const regla = css.match(/\.ui-evento-contenedor \.ui-evento__opciones\.ui-circular \{([^}]*)\}/)

  it('son tres puntos blancos sin caja: sin vidrio, borde ni sombra', () => {
    expect(regla).not.toBeNull()
    expect(regla[1]).toMatch(/background:\s*none/)
    expect(regla[1]).toMatch(/border:\s*0/)
    expect(regla[1]).toMatch(/box-shadow:\s*none/)
    expect(regla[1]).not.toMatch(/vidrio-foto|backdrop-filter:\s*var/)
    expect(regla[1]).toMatch(/color:\s*var\(--tinta-sobre-foto\)/)
  })

  it('mantienen un area de toque de 44 px y foco visible', () => {
    expect(css).toMatch(/\.ui-evento__opciones\.ui-circular\s*\{\s*width:\s*44px;\s*height:\s*44px/)
    expect(css).toMatch(/\.ui-evento__opciones\.ui-circular:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--verde\)/)
  })

  it('la sombra del glifo sale de un token', () => {
    expect(css).toMatch(/\.ui-evento__opciones \.ui-icono\s*\{\s*filter:\s*var\(--sombra-glifo-foto\)/)
  })
})
