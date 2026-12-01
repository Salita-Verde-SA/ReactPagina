import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const perfil = readFileSync(join(fileURLToPath(import.meta.url), '..', 'paginas', 'perfil.css'), 'utf8')
const controles = readFileSync(join(fileURLToPath(import.meta.url), '..', 'ui', 'controles.css'), 'utf8')

describe('acciones de la cabecera del perfil', () => {
  it('el ícono de Compartir es de 16 a 18 px', () => {
    const m = /\.perfil-cabecera__acciones \.ui-circular \.ui-icono \{ width: (\d+)px; height: (\d+)px; \}/.exec(perfil)
    expect(m).not.toBeNull()
    expect(Number(m[1])).toBeGreaterThanOrEqual(16)
    expect(Number(m[1])).toBeLessThanOrEqual(18)
    expect(m[2]).toBe(m[1])
  })

  it('el cuadrado chico mide lo mismo que los botones: 38 px y 34 px desde 768', () => {
    expect(controles).toMatch(/\.ui-circular--sm \{ width: 38px; height: 38px; \}/)
    expect(controles).toMatch(/\.ui-circular--sm \{ width: 34px; height: 34px; \}/)
    expect(controles).toMatch(/min-height: 38px;/)
    expect(controles).toMatch(/\.ui-boton \{ min-height: 34px;/)
  })
})
