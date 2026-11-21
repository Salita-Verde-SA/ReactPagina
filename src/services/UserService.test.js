import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UserService } from './UserService'

const json = (datos, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(datos), { status }))

describe('UserService', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('obtenerUsuario hace GET a /api/usuarios/{id} con cookies', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1' }))
    expect(await UserService.obtenerUsuario('u1')).toEqual({ id: 'u1' })
    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/u1', { credentials: 'include' })
  })

  it('obtenerUsuarioPorUsername usa la ruta por username', async () => {
    fetchMock.mockReturnValue(json({ id: 'u2' }))
    await UserService.obtenerUsuarioPorUsername('ana')
    expect(fetchMock.mock.calls[0][0]).toBe('/api/usuarios/username/ana')
  })

  it('eliminarSeguidor hace POST a la ruta de eliminar-seguidor', async () => {
    fetchMock.mockReturnValue(json({ ok: true }))
    await UserService.eliminarSeguidor('u1', 'u9')
    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/u1/eliminar-seguidor/u9', {
      method: 'POST',
      credentials: 'include',
    })
  })

  it('obtenerUsuario lanza el mismo mensaje si la respuesta no es ok', async () => {
    fetchMock.mockReturnValue(json({}, 404))
    await expect(UserService.obtenerUsuario('x')).rejects.toThrow('Error al obtener usuario')
  })

  it('obtenerSeguidores devuelve [] ante error', async () => {
    fetchMock.mockReturnValue(json({}, 500))
    expect(await UserService.obtenerSeguidores('u1')).toEqual([])
  })

  it('actualizarUsuario hace PUT /usuarios/{id} con el cuerpo JSON y devuelve el usuario', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1', nombre: 'Ana' }))
    const datos = { nombre: 'Ana', apellido: 'Paz', email: 'ana@mail.com' }
    expect(await UserService.actualizarUsuario('u1', datos)).toEqual({ id: 'u1', nombre: 'Ana' })
    const [url, opciones] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/usuarios/u1')
    expect(opciones).toMatchObject({ method: 'PUT', credentials: 'include' })
    expect(JSON.parse(opciones.body)).toEqual(datos)
  })

  it('actualizarUsuario lanza el mensaje del backend y conserva el status (409)', async () => {
    fetchMock.mockReturnValue(json({ mensaje: 'El email ya está registrado' }, 409))
    await expect(UserService.actualizarUsuario('u1', { email: 'x@y.com' })).rejects.toMatchObject({
      status: 409,
      message: 'El email ya está registrado',
    })
  })

  it('contarSeguidoresYSeguidos lee los contadores del servidor (no las listas de ids)', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1', cantidadSeguidores: 12, cantidadSeguidos: 7 }))
    expect(await UserService.contarSeguidoresYSeguidos('u1')).toEqual({ seguidores: 12, siguiendo: 7 })
  })

  it('contarSeguidoresYSeguidos devuelve 0 si el perfil no trae contadores', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1' }))
    expect(await UserService.contarSeguidoresYSeguidos('u1')).toEqual({ seguidores: 0, siguiendo: 0 })
  })
})
