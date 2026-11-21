import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const leer = (nombre) => readFileSync(`src/css/ui/${nombre}`, 'utf8')
const fab = leer('filtrosMovil.css')
const feedback = leer('feedback.css')

describe('espacio de la barra inferior móvil', () => {
  it('el FAB de filtros se apoya sobre --barra-inferior', () => {
    expect(fab).toMatch(/\.ui-fab \{[^}]*bottom:[^;]*var\(--barra-inferior/s)
  })
  it('los avisos suben sobre --barra-inferior', () => {
    expect(feedback).toMatch(/\.ui-toasts \{[^}]*var\(--barra-inferior/s)
  })
})
