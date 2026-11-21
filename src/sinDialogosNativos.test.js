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
    return /\.(jsx?|tsx?)$/.test(ruta) && !/\.test\./.test(ruta) ? [ruta] : []
  })
}

/** Quita comentarios y literales de cadena para no marcar texto que solo menciona estas funciones. */
function codigo(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '""')
}

/** Llamadas a los diálogos nativos del navegador: alert(, confirm(, prompt( (con o sin window.). */
export function dialogosNativos(texto) {
  return codigo(texto).match(/(?<![\w$.])(?:window\.)?(?:alert|confirm|prompt)\s*\(/g) ?? []
}

describe('dialogosNativos()', () => {
  it('detecta alert, confirm y prompt, con o sin window.', () => {
    expect(dialogosNativos('alert("x")')).toHaveLength(1)
    expect(dialogosNativos('if (window.confirm("¿seguro?")) {}')).toHaveLength(1)
    expect(dialogosNativos('const n = prompt( "nombre" )')).toHaveLength(1)
  })
  it('ignora comentarios, cadenas y nombres parecidos', () => {
    expect(dialogosNativos('// alert("x")')).toEqual([])
    expect(dialogosNativos('const t = "usá alert( para avisar"')).toEqual([])
    expect(dialogosNativos('confirmar({ titulo })')).toEqual([])
    expect(dialogosNativos('showAlert(1); obj.alert(2)')).toEqual([])
  })
})

describe('sin diálogos nativos en src (se usan Toast, Alerta y DialogoConfirmacion)', () => {
  const archivos = listar(raiz)
  it('hay archivos que revisar', () => {
    expect(archivos.length).toBeGreaterThan(50)
  })
  it('ningún archivo llama a alert(), confirm() ni prompt()', () => {
    const conLlamadas = archivos
      .filter((ruta) => dialogosNativos(readFileSync(ruta, 'utf8')).length > 0)
      .map((ruta) => relative(raiz, ruta).split(sep).join('/'))
    expect(conLlamadas).toEqual([])
  })
})
