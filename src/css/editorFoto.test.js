// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const css = readFileSync(fileURLToPath(new URL('./paginas/editorFoto.css', import.meta.url)), 'utf8')
const bloque = (selector) => {
  const m = css.match(new RegExp(`${selector.replace(/[.[\]()*+?^$|\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`))
  return m ? m[1] : ''
}

describe('editor de fotos (CSS)', () => {
  it('los controles deslizantes no tienen perilla redonda: solo una marca fina', () => {
    for (const selector of ['.editor-foto__rango input[type="range"]::-webkit-slider-thumb', '.editor-foto__rango input[type="range"]::-moz-range-thumb']) {
      const regla = bloque(selector)
      expect(regla, selector).not.toBe('')
      expect(regla, selector).not.toMatch(/border-radius:\s*50%/)
      expect(regla, selector).not.toMatch(/box-shadow/)
      expect(regla, selector).toMatch(/width:\s*[1-4]px/)
    }
  })

  it('la pista es una linea fina y el valor se ve como tramo verde (--desde/--hasta)', () => {
    for (const selector of ['.editor-foto__rango input[type="range"]::-webkit-slider-runnable-track', '.editor-foto__rango input[type="range"]::-moz-range-track']) {
      const regla = bloque(selector)
      expect(regla, selector).toMatch(/height:\s*[2-4]px/)
      expect(regla, selector).toMatch(/var\(--verde\)/)
      expect(regla, selector).toMatch(/var\(--desde\)/)
      expect(regla, selector).toMatch(/var\(--hasta\)/)
    }
  })

  it('el control enfocado con teclado dibuja el anillo', () => {
    expect(css).toMatch(/\.editor-foto__rango input\[type="range"\]:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--verde\)/)
  })

  it('los filtros son cuadrados chicos con anillo verde activo y tooltip con el nombre', () => {
    expect(bloque('.editor-foto__filtros')).toMatch(/grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(5[2-6]px/)
    expect(bloque('.editor-foto__filtro')).toMatch(/aspect-ratio:\s*1/)
    expect(bloque('.editor-foto__filtro')).toMatch(/border-radius:\s*var\(--radio-foto\)/)
    expect(css).toMatch(/\.editor-foto__filtro\[aria-pressed="true"\]\s*\{[^}]*(outline|box-shadow)[^}]*var\(--verde\)/)
    expect(css).toMatch(/\.editor-foto__filtro::after\s*\{[^}]*content:\s*attr\(data-nombre\)/)
    expect(css).toMatch(/\.editor-foto__filtro:(hover|focus-visible)[^{]*::after|\.editor-foto__filtro:hover::after/)
  })

  it('en escritorio los dos paneles laterales tienen el mismo ancho', () => {
    const grilla = css.match(/grid-template-columns:\s*var\(--ancho-lateral\)\s+minmax\(0,\s*1fr\)\s+var\(--ancho-lateral\)/)
    expect(grilla).not.toBeNull()
  })
})
