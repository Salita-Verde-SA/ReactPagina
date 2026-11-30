// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const css = readFileSync(fileURLToPath(new URL('./paginas/perfil.css', import.meta.url)), 'utf8')
const reglas = (selector) =>
  [...css.matchAll(new RegExp(`${selector}[^{,]*\\{([^}]*)\\}`, 'g'))].map((m) => m[1]).join(' ')

describe('flechas del visor de fotos', () => {
  it('son un chevron blanco sin caja: sin fondo, borde ni sombra de relieve', () => {
    const base = reglas('\\.perfil-visor \\.perfil-visor__flecha')
    expect(base).toMatch(/background:\s*none|background:\s*transparent/)
    expect(base).toMatch(/border:\s*0/)
    expect(base).toMatch(/box-shadow:\s*none/)
    expect(base).toMatch(/color:\s*var\(--tinta-sobre-foto\)/)
    expect(base).not.toMatch(/relieve|neumorf/)
  })

  it('el area tactil es de al menos 44 px y el foco con teclado se ve', () => {
    const base = reglas('\\.perfil-visor \\.perfil-visor__flecha')
    expect(base).toMatch(/width:\s*(4[4-9]|[5-9]\d)px/)
    expect(base).toMatch(/height:\s*(4[4-9]|[5-9]\d)px/)
    expect(css).toMatch(/\.perfil-visor__flecha:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--verde\)/)
  })

  it('la sombra del glifo sale de un token', () => {
    expect(css).toMatch(/filter:\s*var\(--sombra-glifo-foto\)/)
  })

  it('el menu "•••" del visor son solo tres puntos blancos: sin vidrio, borde ni sombra, con area de 44 px', () => {
    const boton = reglas('\\.perfil-visor__menu-boton')
    expect(boton).toMatch(/background:\s*none/)
    expect(boton).toMatch(/border:\s*0/)
    expect(boton).toMatch(/box-shadow:\s*none/)
    expect(boton).not.toMatch(/vidrio|backdrop/)
    expect(boton).toMatch(/width:\s*44px/)
    expect(css).toMatch(/\.perfil-visor__menu-boton \.ui-icono\s*\{[^}]*filter:\s*var\(--sombra-glifo-foto\)/)
  })

  it('la foto activa siempre queda centrada: carrusel centrado y flechas fuera del flujo (tambien deshabilitadas)', () => {
    const carrusel = reglas('[.]perfil-visor__carrusel')
    expect(carrusel).toMatch(/justify-self:\s*center/)
    expect(carrusel).toMatch(/align-self:\s*center/)
    expect(reglas('[.]perfil-visor [.]perfil-visor__flecha')).toMatch(/position:\s*absolute/)
    expect(css).not.toMatch(/\.perfil-visor__flecha:disabled\s*\{[^}]*position:/)
  })

  it('en tactil se ocultan visualmente sin display:none (siguen para lectores de pantalla)', () => {
    const bloque = css.match(/@media \(pointer: coarse\), \(hover: none\)\s*\{([\s\S]*?)\n\}/)
    expect(bloque, 'falta la media query de entrada tactil').not.toBeNull()
    expect(bloque[1]).toMatch(/perfil-visor__flecha/)
    expect(bloque[1]).toMatch(/clip-path:\s*inset\(50%\)/)
    expect(bloque[1]).toMatch(/pointer-events:\s*none/)
    expect(bloque[1]).not.toMatch(/display:\s*none/)
  })

  it('la descripcion es una pildora de vidrio como el chip del autor, del ancho de la tarjeta y en 2 lineas', () => {
    const pildora = reglas('[.]perfil-visor__pildora')
    expect(pildora).toMatch(/background:\s*var\(--vidrio-foto\)/)
    expect(pildora).toMatch(/border:\s*1px solid var\(--borde-vidrio-foto\)/)
    expect(pildora).toMatch(/border-radius:\s*var\(--radio-pildora\)|border-radius:\s*9999px/)
    expect(pildora).toMatch(/max-width:\s*var\(--ancho-tarjeta\)/)
    expect(pildora).toMatch(/backdrop-filter:\s*var\(--blur-vidrio\)/)
    const texto = reglas('[.]perfil-visor__pildora [.]perfil-visor__leyenda')
    expect(texto).toMatch(/-webkit-line-clamp:\s*2/)
    expect(texto).toMatch(/text-wrap:\s*balance/)
  })

  it('la capsula queda pegada bajo la tarjeta (10 px) y centrada, no al pie de la pantalla', () => {
    const debajo = reglas('[.]perfil-visor__debajo')
    expect(debajo).toMatch(/position:\s*absolute/)
    expect(debajo).toMatch(/top:\s*calc\(100%\s*\+\s*10px\)/)
    expect(debajo).toMatch(/left:\s*50%/)
    expect(debajo).toMatch(/translateX\(-50%\)/)
    expect(debajo).toMatch(/display:\s*flex/)
    expect(debajo).toMatch(/gap:\s*8px/)
  })
})
