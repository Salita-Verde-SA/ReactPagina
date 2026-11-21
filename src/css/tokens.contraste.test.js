// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { leerTokens } from '../utils/tokensCss'
import { componer, ratioContraste } from '../utils/contraste'
import { PARES_CONTRASTE } from '../utils/paresContraste'

// Los grupos de "Modo claro" agregan 'claro' aquí (design D1).
const TEMAS_ACTIVOS = ['oscuro']

const css = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8')
const SELECTOR = { oscuro: [':root'], claro: ['body.claro', ':root'] }

function valor(tokens, ref) {
  return ref.startsWith('--') ? tokens[ref] : ref
}

describe.each(TEMAS_ACTIVOS)('contraste de tokens, tema %s', (tema) => {
  const tokens = leerTokens(css, ...SELECTOR[tema])
  const pares = PARES_CONTRASTE.filter((p) => p.temas.includes(tema))

  it('hay pares que verificar', () => {
    expect(pares.length).toBeGreaterThan(20)
  })

  it('todos los pares cumplen su mínimo', () => {
    const fallos = []
    for (const p of pares) {
      let fondo = valor(tokens, p.fondo)
      if (fondo === undefined || valor(tokens, p.texto) === undefined) {
        fallos.push(`${p.texto} / ${p.fondo}: token inexistente`)
        continue
      }
      if (p.sobre) fondo = componer(fondo, valor(tokens, p.sobre))
      const ratio = ratioContraste(valor(tokens, p.texto), fondo)
      if (ratio < p.minimo) fallos.push(`${p.texto} sobre ${p.fondo}${p.sobre ? ` (sobre ${p.sobre})` : ''}: ${ratio.toFixed(2)} < ${p.minimo}`)
    }
    expect(fallos, fallos.join('\n')).toEqual([])
  })
})
