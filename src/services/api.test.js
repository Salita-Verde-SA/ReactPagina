import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, apiFetch, construirUrl, alRecibir401 } from './api'

function respuesta(cuerpo, { status = 200, tipo = 'application/json' } = {}) {
  return new Response(cuerpo, { status, headers: tipo ? { 'Content-Type': tipo } : {} })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('construirUrl', () => {
  it('usa VITE_API_URL sin barra final', () => {
    vi.stubEnv('VITE_API_URL', 'http://192.168.0.10:8090/api/')
    expect(construirUrl('/usuarios/1')).toBe('http://192.168.0.10:8090/api/usuarios/1')
  })

  it('con otro valor de VITE_API_URL usa ese valor', () => {
    vi.stubEnv('VITE_API_URL', 'https://rumble.example.com/api')
    expect(construirUrl('/auth/me')).toBe('https://rumble.example.com/api/auth/me')
  })

  it('cae a /api si la variable está ausente o vacía', () => {
    vi.stubEnv('VITE_API_URL', '')
    expect(construirUrl('/usuarios/1')).toBe('/api/usuarios/1')
  })

  it('agrega la barra inicial si la ruta no la tiene (una sola barra)', () => {
    vi.stubEnv('VITE_API_URL', '')
    expect(construirUrl('auth/me')).toBe('/api/auth/me')
    expect(construirUrl('/auth/me')).toBe('/api/auth/me')
  })
})

describe('apiFetch', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('construye la URL, conserva método y agrega credentials include', async () => {
    fetchMock.mockResolvedValue(respuesta('{}'))
    await apiFetch('/auth/logout', { method: 'POST' })
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST', credentials: 'include' })
  })

  it('conserva headers y body del llamador', async () => {
    fetchMock.mockResolvedValue(respuesta('{}'))
    await apiFetch('/x', { method: 'PUT', headers: { 'X-Test': '1' }, body: 'abc' })
    expect(fetchMock).toHaveBeenCalledWith('/api/x', {
      method: 'PUT',
      headers: { 'X-Test': '1' },
      body: 'abc',
      credentials: 'include',
    })
  })

  it('funciona sin opciones', async () => {
    fetchMock.mockResolvedValue(respuesta('{}'))
    await apiFetch('/auth/validate')
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/validate', { credentials: 'include' })
  })

  it('no lanza con 404 y devuelve el Response crudo', async () => {
    fetchMock.mockResolvedValue(respuesta('nada', { status: 404 }))
    const res = await apiFetch('/no-existe')
    expect(res.ok).toBe(false)
    expect(res.status).toBe(404)
  })
})

describe('api.* (helpers JSON)', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('post con objeto serializa JSON y fija Content-Type', async () => {
    fetchMock.mockResolvedValue(respuesta('{"ok":true}'))
    const datos = await api.post('/auth/login', { email: 'a@b.c', password: 'x' })
    const [url, opciones] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/login')
    expect(opciones.method).toBe('POST')
    expect(opciones.credentials).toBe('include')
    expect(opciones.body).toBe(JSON.stringify({ email: 'a@b.c', password: 'x' }))
    expect(opciones.headers['Content-Type']).toBe('application/json')
    expect(datos).toEqual({ ok: true })
  })

  it('put y patch usan su método con body JSON', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuesta('{}')))
    await api.put('/a', { n: 1 })
    await api.patch('/b', { n: 2 })
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT')
    expect(fetchMock.mock.calls[1][1].method).toBe('PATCH')
    expect(fetchMock.mock.calls[1][1].body).toBe('{"n":2}')
  })

  it('post con FormData lo envía tal cual y sin Content-Type', async () => {
    fetchMock.mockResolvedValue(respuesta('{}'))
    const formData = new FormData()
    formData.append('archivo', new Blob(['x']), 'a.jpg')
    await api.post('/publicaciones/1/portada', formData)
    const [, opciones] = fetchMock.mock.calls[0]
    expect(opciones.body).toBe(formData)
    expect(opciones.headers?.['Content-Type']).toBeUndefined()
  })

  it('get y delete no envían body', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(respuesta('[]')))
    expect(await api.get('/lista')).toEqual([])
    await api.delete('/lista/1')
    expect(fetchMock.mock.calls[0][1].method).toBe('GET')
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE')
    expect(fetchMock.mock.calls[1][1].body).toBeUndefined()
  })

  it('devuelve null con 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    expect(await api.delete('/x/1')).toBeNull()
  })

  it('devuelve null con 200 y cuerpo vacío', async () => {
    fetchMock.mockResolvedValue(respuesta('', { tipo: null }))
    expect(await api.get('/vacio')).toBeNull()
  })

  it('400 con {mensaje} lanza ApiError con status y message', async () => {
    fetchMock.mockResolvedValue(respuesta('{"mensaje":"Email ya registrado"}', { status: 400 }))
    const error = await api.post('/auth/register', {}).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toBeInstanceOf(Error)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Email ya registrado')
    expect(error.datos).toEqual({ mensaje: 'Email ya registrado' })
  })

  it('toma message o error si no hay mensaje', async () => {
    fetchMock.mockResolvedValueOnce(respuesta('{"message":"M"}', { status: 400 }))
    fetchMock.mockResolvedValueOnce(respuesta('{"error":"E"}', { status: 400 }))
    expect((await api.get('/a').catch((e) => e)).message).toBe('M')
    expect((await api.get('/b').catch((e) => e)).message).toBe('E')
  })

  it('500 con texto deja el texto en datos y un message genérico con el status', async () => {
    fetchMock.mockResolvedValue(respuesta('Boom interno', { status: 500, tipo: 'text/plain' }))
    const error = await api.get('/rota').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(500)
    expect(error.datos).toBe('Boom interno')
    expect(error.message).toContain('500')
  })
})

describe('alRecibir401', () => {
  let fetchMock
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', '')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('avisa a los oyentes cuando una petición fuera de /auth devuelve 401 y sigue devolviendo la respuesta', async () => {
    fetchMock.mockResolvedValue(respuesta('{}', { status: 401 }))
    const oyente = vi.fn()
    const baja = alRecibir401(oyente)
    const r = await apiFetch('/carrito')
    expect(r.status).toBe(401)
    expect(oyente).toHaveBeenCalledTimes(1)
    baja()
  })

  it.each(['/auth/login', '/auth/validate', '/auth/register'])('no avisa por 401 en %s', async (ruta) => {
    fetchMock.mockResolvedValue(respuesta('{}', { status: 401 }))
    const oyente = vi.fn()
    const baja = alRecibir401(oyente)
    await apiFetch(ruta)
    expect(oyente).not.toHaveBeenCalled()
    baja()
  })

  it('no avisa con otros estados ni después de darse de baja', async () => {
    const oyente = vi.fn()
    const baja = alRecibir401(oyente)
    fetchMock.mockResolvedValueOnce(respuesta('{}', { status: 403 }))
    await apiFetch('/x')
    baja()
    fetchMock.mockResolvedValueOnce(respuesta('{}', { status: 401 }))
    await apiFetch('/x')
    expect(oyente).not.toHaveBeenCalled()
  })
})
