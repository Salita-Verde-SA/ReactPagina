// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative, sep } from 'node:path'
import { clasesIconoCdn } from './utils/iconosCdn'

const raiz = fileURLToPath(new URL('.', import.meta.url))

function listar(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre)
    return statSync(ruta).isDirectory() ? listar(ruta) : /\.jsx$/.test(ruta) && !/\.test\./.test(ruta) ? [ruta] : []
  })
}
const rel = (ruta) => relative(raiz, ruta).split(sep).join('/')
const archivos = listar(raiz).map((ruta) => [rel(ruta), ruta])

describe('clasesIconoCdn', () => {
  it('detecta clases de las tres fuentes', () => {
    expect(clasesIconoCdn('<i className="bi bi-arrow-left"></i>')).toEqual(['bi-arrow-left'])
    expect(clasesIconoCdn('<i className="fas fa-trash-alt"/>')).toEqual(['fa-trash-alt'])
    expect(clasesIconoCdn('<i className="bx bxs-user bxl-github"/>')).toEqual(['bxs-user', 'bxl-github'])
  })
  it('detecta clases compuestas con ternarios', () => {
    expect(clasesIconoCdn("className={`bi ${v ? 'bi-eye-slash' : 'bi-eye'} x`}")).toEqual(['bi-eye-slash', 'bi-eye'])
  })
  it('no confunde nombres propios que solo se parecen', () => {
    expect(clasesIconoCdn('<div className="fab--oculto bio-card fax-bar" />')).toEqual([])
    expect(clasesIconoCdn('<Icono nombre="volver" />')).toEqual([])
  })
})

describe('higiene de íconos CDN en src/**/*.jsx', () => {
  it('hay archivos que revisar', () => {
    expect(archivos.length).toBeGreaterThan(50)
  })
  it('ningún archivo usa clases de Boxicons, Font Awesome ni Bootstrap Icons', () => {
    const conClases = archivos
      .filter(([, ruta]) => clasesIconoCdn(readFileSync(ruta, 'utf8')).length > 0)
      .map(([a]) => a)
    expect(conClases).toEqual([])
  })
})

describe('index.html', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8')
  it.each(['boxicons', 'font-awesome', 'bootstrap-icons'])('no carga %s', (fuente) => {
    expect(html.toLowerCase()).not.toContain(fuente)
  })
  it('no enlaza hojas de estilo externas de íconos (CDN)', () => {
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"[^>]+href="https?:\/\/(unpkg|cdnjs|cdn\.jsdelivr)/i)
  })
})
