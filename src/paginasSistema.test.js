// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative, sep } from 'node:path'

const raiz = fileURLToPath(new URL('.', import.meta.url))

function listar(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) return listar(ruta)
    return /\.jsx$/.test(ruta) && !/\.test\./.test(ruta) ? [ruta] : []
  })
}
const rel = (ruta) => relative(raiz, ruta).split(sep).join('/')

const CLASES_HEREDADAS = ['btn', 'tab-button', 'back-link', 'empty-list-message']

/** Clases heredadas de controles viejos presentes en un `className` literal. */
export function clasesHeredadas(texto) {
  const usadas = []
  for (const [, valor] of texto.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
    const palabras = (valor ?? '').split(/\s+/)
    for (const clase of CLASES_HEREDADAS) {
      if (palabras.includes(clase) || palabras.some((p) => p.startsWith(`${clase}-`) && clase === 'btn')) usadas.push(clase)
    }
  }
  return usadas
}

/** Etiquetas `<img ...>` (incluso en varias líneas) sin atributo `alt`. */
export function imagenesSinAlt(texto) {
  return [...texto.matchAll(/<img\b[^>]*?>/gs)].map((m) => m[0]).filter((etiqueta) => !/\balt\b/.test(etiqueta))
}

describe('detectores', () => {
  it('clasesHeredadas encuentra controles viejos y no confunde nombres propios', () => {
    expect(clasesHeredadas('<a className="btn btn-primary">')).toEqual(['btn'])
    expect(clasesHeredadas('<Link className="back-link bottom-link">')).toEqual(['back-link'])
    expect(clasesHeredadas('<p className="empty-list-message">')).toEqual(['empty-list-message'])
    expect(clasesHeredadas('<div className="ui-boton gerente-btn tab-buttons">')).toEqual([])
  })
  it('imagenesSinAlt detecta etiquetas sin alt, también en varias líneas', () => {
    expect(imagenesSinAlt('<img src="/a.png" />')).toHaveLength(1)
    expect(imagenesSinAlt('<img\n  src={x}\n  alt=""\n/>')).toEqual([])
    expect(imagenesSinAlt('<img src={x} alt={nombre} />')).toEqual([])
  })
})

describe('páginas migradas al sistema de diseño', () => {
  const paginas = listar(join(raiz, 'pages')).concat(listar(join(raiz, 'components')))
  it('hay páginas que revisar', () => {
    expect(paginas.length).toBeGreaterThan(30)
  })
  it('src/pages/**/*.jsx no usa btn, tab-button, back-link ni empty-list-message', () => {
    const usos = listar(join(raiz, 'pages'))
      .filter((ruta) => clasesHeredadas(readFileSync(ruta, 'utf8')).length > 0)
      .map(rel)
    expect(usos).toEqual([])
  })
  it('ninguna imagen de páginas ni componentes carece de alt', () => {
    const sinAlt = paginas.filter((ruta) => imagenesSinAlt(readFileSync(ruta, 'utf8')).length > 0).map(rel)
    expect(sinAlt).toEqual([])
  })
})
