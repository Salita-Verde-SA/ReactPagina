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

  it('contarSeguidoresYSeguidos lee los contadores del servidor (no las listas de ids)', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1', cantidadSeguidores: 12, cantidadSeguidos: 7, cantidadEventosAsistidos: 4 }))
    expect(await UserService.contarSeguidoresYSeguidos('u1')).toEqual({ seguidores: 12, siguiendo: 7, checkIns: 4 })
  })

  it('contarSeguidoresYSeguidos devuelve 0 si el perfil no trae contadores', async () => {
    fetchMock.mockReturnValue(json({ id: 'u1' }))
    expect(await UserService.contarSeguidoresYSeguidos('u1')).toEqual({ seguidores: 0, siguiendo: 0, checkIns: 0 })
  })
})
