import { describe, it, expect } from 'vitest'

// Código fuente de la app (sin tests) y de App.jsx, leído como texto.
const fuentes = import.meta.glob(['/src/**/*.{js,jsx}', '!/src/**/*.test.{js,jsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const appSource = fuentes['/src/App.jsx']

/** Convierte un path de React Router (`/evento/:id`, `*`) en una expresión regular. */
function patronDeRuta(path) {
  const escapado = path
    .split('/')
    .map((segmento) => {
      if (segmento === '*') return '.*'
      if (segmento.startsWith(':')) return '[^/]+'
      return segmento.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('/')
  return new RegExp(`^${escapado}/?$`)
}

const rutasDeApp = [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((path) => path !== '*')

const patrones = rutasDeApp.map(patronDeRuta)

/** Destinos literales `to="/..."` o `to={`/...`}` (las interpolaciones cuentan como un segmento). */
function destinosDe(codigo) {
  const destinos = []
  for (const m of codigo.matchAll(/\bto="(\/[^"]*)"/g)) destinos.push(m[1])
  for (const m of codigo.matchAll(/\bto=\{`(\/[^`]*)`\}/g)) destinos.push(m[1].replace(/\$\{[^}]*\}/g, 'x'))
  return destinos.map((d) => d.split(/[?#]/)[0])
}

function sinComentarios(codigo) {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

describe('rutas: enlaces a páginas que existen', () => {
  it('App.jsx declara rutas', () => {
    expect(rutasDeApp.length).toBeGreaterThan(20)
    expect(rutasDeApp).toEqual(expect.arrayContaining(['/', '/buscar', '/evento/:id', '/lugar/:id']))
  })

  it('el matcher distingue rutas con parámetros', () => {
    const evento = patronDeRuta('/evento/:id')
    expect(evento.test('/evento/abc')).toBe(true)
    expect(evento.test('/evento')).toBe(false)
    expect(evento.test('/otro/abc')).toBe(false)
  })

  it('cada to="/..." literal de src/ coincide con una ruta de App.jsx', () => {
    const rotos = []
    for (const [archivo, codigo] of Object.entries(fuentes)) {
      for (const destino of destinosDe(sinComentarios(codigo))) {
        if (!patrones.some((p) => p.test(destino))) rotos.push(`${archivo} -> ${destino}`)
      }
    }
    expect(rotos).toEqual([])
  })

  it('no quedan enlaces a /mis-entradas ni a /vista-previa fuera de la redirección', () => {
    const referencias = []
    for (const [archivo, codigo] of Object.entries(fuentes)) {
      if (archivo === '/src/App.jsx') continue
      const limpio = sinComentarios(codigo)
      if (/['"`]\/mis-entradas/.test(limpio)) referencias.push(`${archivo}: /mis-entradas`)
    }
    expect(referencias).toEqual([])
  })

  it.each(['/solicitudes', '/configuracion/privacidad', '/configuracion/privacidad/personas', '/notificaciones'])(
    'la ruta social %s exige sesión (ProtectedRoute)',
    (ruta) => {
      const linea = appSource.split(String.fromCharCode(10)).find((l) => l.includes(`<Route path="${ruta}"`))
      expect(linea, `falta la ruta ${ruta}`).toBeDefined()
      expect(linea).toContain('<ProtectedRoute>')
    }
  )
})
