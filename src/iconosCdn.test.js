// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative, sep } from 'node:path'
import { clasesIconoCdn } from './utils/iconosCdn'

// Archivos que todavía usan clases de Boxicons / Font Awesome / Bootstrap Icons.
// Cada grupo de la migración vacía su parte; al cierre del change debe quedar vacía (y se elimina).
const PENDIENTES = [
  'components/ProfilePicModal.jsx',
  'pages/AmigosBusquedaySolicitudes.jsx',
  'pages/CambiarContrasena.jsx',
  'pages/Carrito.jsx',
  'pages/Configuraciones.jsx',
  'pages/CrearEventoBoliche.jsx',
  'pages/EditarPerfil.jsx',
  'pages/EliminarCuenta.jsx',
  'pages/IniciarSesion.jsx',
  'pages/IniciarSesionAdmin.jsx',
  'pages/NotFound.jsx',
  'pages/Perfil.jsx',
  'pages/PoliticaDevolucion.jsx',
  'pages/PoliticaPrivacidad.jsx',
  'pages/PoliticaPrivacidadContenido.jsx',
  'pages/PoliticadeServicio.jsx',
  'pages/QuienesSomos.jsx',
  'pages/RecuperarContrasena.jsx',
  'pages/RegistrarAdministrador.jsx',
  'pages/Registrarse.jsx',
  'pages/UserConnections.jsx',
  'pages/UserProfile.jsx',
  'pages/VistaAdminBoliche.jsx',
  'pages/VistaAdministrador.jsx',
]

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
  const conClases = archivos.filter(([, ruta]) => clasesIconoCdn(readFileSync(ruta, 'utf8')).length > 0).map(([a]) => a)

  it('solo los archivos de PENDIENTES usan clases de íconos CDN', () => {
    expect(conClases.filter((a) => !PENDIENTES.includes(a))).toEqual([])
  })
  it('PENDIENTES no lista archivos que ya están limpios (hay que quitarlos)', () => {
    expect(PENDIENTES.filter((a) => !conClases.includes(a))).toEqual([])
  })
})
