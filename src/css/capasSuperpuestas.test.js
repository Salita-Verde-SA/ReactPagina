import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const leerCss = (...partes) => readFileSync(join(fileURLToPath(import.meta.url), '..', ...partes), 'utf8')
const tokens = leerCss('tokens.css')
const numero = (css, nombre) => [...css.matchAll(new RegExp('--' + nombre + ':\\s*(\\d+)', 'g'))].map((m) => Number(m[1]))

describe('capas superpuestas: confirmaciones y avisos van siempre arriba de visores, hojas y editores', () => {
  it('existen capas propias para diálogos y avisos, por encima de --z-modal, en los dos temas', () => {
    const modal = numero(tokens, 'z-modal')
    const dialogo = numero(tokens, 'z-dialogo')
    const toast = numero(tokens, 'z-toast')
    expect(dialogo.length).toBeGreaterThanOrEqual(2)
    expect(toast.length).toBeGreaterThanOrEqual(2)
    expect(Math.min(...dialogo)).toBeGreaterThan(Math.max(...modal))
    expect(Math.min(...toast)).toBeGreaterThan(Math.max(...dialogo))
  })

  it('el fondo del diálogo de confirmación usa la capa de diálogos', () => {
    const css = leerCss('shell', 'modal.css')
    const regla = css.slice(css.indexOf('.ui-modal__fondo {'), css.indexOf('}', css.indexOf('.ui-modal__fondo {')))
    expect(regla).toMatch(/z-index:\s*var\(--z-dialogo\)/)
  })

  it('los avisos usan la capa de avisos', () => {
    const css = leerCss('ui', 'feedback.css')
    expect(css.slice(css.indexOf('.ui-toasts {'), css.indexOf('}', css.indexOf('.ui-toasts {')))).toMatch(/z-index:\s*var\(--z-toast\)/)
  })
})
