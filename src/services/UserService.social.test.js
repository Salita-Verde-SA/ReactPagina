import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UserService } from './UserService'
import { notificacionesService } from './notificacionesService'
import { ApiError } from './api'

const json = (datos, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(datos), { status }))

describe('UserService (red social)', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn().mockImplementation(() => json({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const llamada = () => {
    const [url, opciones] = fetchMock.mock.calls[0]
    return { url, metodo: opciones.method, cuerpo: opciones.body ? JSON.parse(opciones.body) : undefined }
  }

  it.each([
    ['seguir', () => UserService.seguir('u2'), '/api/usuarios/u2/seguimiento', 'POST'],
    ['dejarDeSeguir', () => UserService.dejarDeSeguir('u2'), '/api/usuarios/u2/seguimiento', 'DELETE'],
    ['relacion', () => UserService.relacion('u2'), '/api/usuarios/u2/relacion', 'GET'],
    ['seguidoresEnComun', () => UserService.seguidoresEnComun('u2'), '/api/usuarios/u2/seguidores-en-comun', 'GET'],
    ['quitarSeguidor', () => UserService.quitarSeguidor('u3'), '/api/usuarios/me/seguidores/u3', 'DELETE'],
    ['aceptar', () => UserService.aceptar('s1'), '/api/solicitudes/s1/aceptar', 'POST'],
    ['rechazar', () => UserService.rechazar('s1'), '/api/solicitudes/s1/rechazar', 'POST'],
    ['privacidad', () => UserService.privacidad(), '/api/usuarios/me/privacidad', 'GET'],
    ['renombrarFototeca', () => UserService.renombrarFototeca('Mis fotitos'), '/api/usuarios/me/fototeca', 'PATCH'],
    ['bloquear', () => UserService.bloquear('u9'), '/api/usuarios/u9/bloqueo', 'POST'],
    ['desbloquear', () => UserService.desbloquear('u9'), '/api/usuarios/u9/bloqueo', 'DELETE'],
  ])('%s usa la URL y el método correctos', async (_nombre, accion, url, metodo) => {
    await accion()
    expect(llamada()).toMatchObject({ url, metodo })
  })

  it('seguidores y seguidos paginan con page y size', async () => {
    await UserService.seguidores('u2', 3, 20)
    expect(llamada().url).toBe('/api/usuarios/u2/seguidores?page=3&size=20')
    fetchMock.mockClear()
    await UserService.seguidos('u2')
    expect(llamada().url).toBe('/api/usuarios/u2/seguidos?page=0')
  })

  it('las solicitudes recibidas y enviadas son rutas me paginadas', async () => {
    await UserService.solicitudesRecibidas(1)
    expect(llamada().url).toBe('/api/usuarios/me/solicitudes/recibidas?page=1')
    fetchMock.mockClear()
    await UserService.solicitudesEnviadas()
    expect(llamada().url).toBe('/api/usuarios/me/solicitudes/enviadas?page=0')
  })

  it('renombrarFototeca envía el título en el cuerpo', async () => {
    await UserService.renombrarFototeca('Mis fotitos')
    expect(llamada().cuerpo).toEqual({ titulo: 'Mis fotitos' })
  })

  it('cambiarPrivacidad hace PATCH con solo lo enviado', async () => {
    await UserService.cambiarPrivacidad({ privada: false })
    expect(llamada()).toMatchObject({ url: '/api/usuarios/me/privacidad', metodo: 'PATCH', cuerpo: { privada: false } })
  })

  it('candidatos manda q solo si hay texto y escapa caracteres', async () => {
    await UserService.candidatos({ q: 'a&b', page: 2 })
    expect(llamada().url).toBe('/api/usuarios/me/privacidad/candidatos?q=a%26b&page=2')
    fetchMock.mockClear()
    await UserService.candidatos({})
    expect(llamada().url).toBe('/api/usuarios/me/privacidad/candidatos?page=0')
  })

  it('guardarSeleccion hace PUT con agregar y quitar', async () => {
    await UserService.guardarSeleccion({ agregar: ['a'], quitar: ['b'] })
    expect(llamada()).toMatchObject({
      url: '/api/usuarios/me/privacidad/seleccion',
      metodo: 'PUT',
      cuerpo: { agregar: ['a'], quitar: ['b'] },
    })
  })

  it('bloqueados pagina', async () => {
    await UserService.bloqueados(2)
    expect(llamada().url).toBe('/api/usuarios/me/bloqueados?page=2')
  })

  it('perfilPorUsername codifica el username', async () => {
    await UserService.perfilPorUsername('a b')
    expect(llamada().url).toBe('/api/usuarios/username/a%20b')
  })

  it('los errores se propagan como ApiError con status y mensaje del servidor', async () => {
    fetchMock.mockImplementation(() => json({ mensaje: 'Ya no está pendiente' }, 409))
    await expect(UserService.aceptar('s1')).rejects.toMatchObject({ status: 409, message: 'Ya no está pendiente' })
    await expect(UserService.aceptar('s1')).rejects.toBeInstanceOf(ApiError)
  })

  it('un 429 llega como ApiError para que la pantalla muestre el mensaje', async () => {
    fetchMock.mockImplementation(() => json({ mensaje: 'Demasiadas solicitudes' }, 429))
    await expect(UserService.seguir('u2')).rejects.toMatchObject({ status: 429 })
  })
})

describe('notificacionesService', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn().mockImplementation(() => json({ cantidad: 2 }))
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('listar, noLeidas y marcarLeidas usan las rutas de notificaciones', async () => {
    await notificacionesService.listar(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/notificaciones?page=1')
    expect(await notificacionesService.noLeidas()).toBe(2)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/notificaciones/no-leidas')
    await notificacionesService.marcarLeidas(['n1', 'n2'])
    expect(fetchMock.mock.calls[2][0]).toBe('/api/notificaciones/leidas')
    expect(fetchMock.mock.calls[2][1].method).toBe('POST')
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ ids: ['n1', 'n2'] })
  })

  it('marcarLeidas sin ids marca todas (cuerpo vacío)', async () => {
    await notificacionesService.marcarLeidas()
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({})
  })
})
