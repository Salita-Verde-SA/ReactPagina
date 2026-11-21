import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'

function respuesta(status, cuerpo) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(cuerpo),
    text: () => Promise.resolve(JSON.stringify(cuerpo)),
  })
}

let rutas

beforeEach(() => {
  rutas = {}
  vi.stubGlobal(
    'fetch',
    vi.fn((url) => {
      const ruta = String(url).replace(/^\/api/, '')
      const manejador = rutas[ruta]
      return manejador ? manejador() : respuesta(404, { mensaje: 'sin mock' })
    })
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function renderAuth() {
  const hook = renderHook(() => useAuth(), { wrapper: AuthProvider })
  await waitFor(() => expect(hook.result.current.cargando).toBe(false))
  return hook
}

describe('AuthContext.register', () => {
  it('guarda como usuario el campo usuario de la respuesta y lo devuelve en resultado.usuario', async () => {
    rutas['/auth/validate'] = () => respuesta(401, { valido: false })
    rutas['/auth/register'] = () =>
      respuesta(200, { usuario: { id: 'u1', roles: ['USER'] }, mensaje: 'Registro exitoso' })
    const { result } = await renderAuth()

    let resultado
    await act(async () => {
      resultado = await result.current.register({ username: 'ana' })
    })

    expect(resultado).toEqual({ exito: true, usuario: { id: 'u1', roles: ['USER'] } })
    expect(result.current.usuario).toEqual({ id: 'u1', roles: ['USER'] })
    expect(result.current.autenticado).toBe(true)
  })

  it('devuelve el mensaje del servidor (JSON) cuando el registro falla', async () => {
    rutas['/auth/validate'] = () => respuesta(401, { valido: false })
    rutas['/auth/register'] = () => respuesta(409, { status: 409, mensaje: 'El email ya está registrado' })
    const { result } = await renderAuth()

    let resultado
    await act(async () => {
      resultado = await result.current.register({ username: 'ana' })
    })

    expect(resultado).toEqual({ exito: false, mensaje: 'El email ya está registrado' })
    expect(result.current.autenticado).toBe(false)
  })
})

describe('AuthContext.validarSesion', () => {
  it('está expuesta y recarga el usuario con sus roles desde /auth/validate', async () => {
    rutas['/auth/validate'] = () => respuesta(401, { valido: false })
    const { result } = await renderAuth()
    expect(result.current.usuario).toBeNull()
    expect(typeof result.current.validarSesion).toBe('function')

    rutas['/auth/validate'] = () =>
      respuesta(200, { valido: true, usuario: { id: 'g1', administradorId: 'a1', roles: ['USER', 'GERENTE'] } })
    await act(async () => {
      await result.current.validarSesion()
    })

    expect(result.current.autenticado).toBe(true)
    expect(result.current.usuario.roles).toEqual(['USER', 'GERENTE'])
  })

  it('si la sesión no es válida deja usuario en null', async () => {
    rutas['/auth/validate'] = () =>
      respuesta(200, { valido: true, usuario: { id: 'g1', roles: ['USER'] } })
    const { result } = await renderAuth()
    expect(result.current.autenticado).toBe(true)

    rutas['/auth/validate'] = () => respuesta(401, { valido: false })
    await act(async () => {
      await result.current.validarSesion()
    })

    expect(result.current.usuario).toBeNull()
    expect(result.current.autenticado).toBe(false)
  })
})

describe('AuthContext.roles', () => {
  it('expone los roles del usuario validado', async () => {
    rutas['/auth/validate'] = () =>
      respuesta(200, { valido: true, usuario: { id: 'u1', roles: ['USER', 'GERENTE'] } })
    const { result } = await renderAuth()
    expect(result.current.roles).toEqual(['USER', 'GERENTE'])
  })

  it('es un array vacío para anónimos o usuarios sin roles', async () => {
    rutas['/auth/validate'] = () => respuesta(401, { valido: false })
    const { result } = await renderAuth()
    expect(result.current.roles).toEqual([])
  })
})

describe('AuthContext.actualizarUsuario', () => {
  it('mezcla los campos nuevos en el usuario conservando los demás', async () => {
    rutas['/auth/validate'] = () =>
      respuesta(200, { valido: true, usuario: { id: 'u1', nombre: 'Ana', roles: ['USER'] } })
    const { result } = await renderAuth()

    act(() => result.current.actualizarUsuario({ nombre: 'Anita', email: 'a@mail.com' }))

    expect(result.current.usuario).toEqual({ id: 'u1', nombre: 'Anita', email: 'a@mail.com', roles: ['USER'] })
  })

  it('no hace nada si no hay datos', async () => {
    rutas['/auth/validate'] = () => respuesta(200, { valido: true, usuario: { id: 'u1', roles: ['USER'] } })
    const { result } = await renderAuth()
    act(() => result.current.actualizarUsuario(null))
    expect(result.current.usuario).toEqual({ id: 'u1', roles: ['USER'] })
  })
})
