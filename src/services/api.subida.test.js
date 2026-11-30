import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, alRecibir401 } from './api'

/** XHR falso: guarda lo pedido y deja que el test dispare progreso, fin, error o aborto. */
class XhrFalso {
  static ultimo = null
  constructor() {
    XhrFalso.ultimo = this
    this.upload = {}
    this.headers = {}
    this.abortado = false
  }
  open(metodo, url) {
    this.metodo = metodo
    this.url = url
  }
  send(cuerpo) {
    this.cuerpo = cuerpo
  }
  abort() {
    this.abortado = true
    this.onabort?.()
  }
  responder(status, texto) {
    this.status = status
    this.responseText = texto
    this.onload?.()
  }
}

beforeEach(() => {
  XhrFalso.ultimo = null
  vi.stubEnv('VITE_API_URL', '')
  vi.stubGlobal('XMLHttpRequest', XhrFalso)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('api.subirConProgreso', () => {
  it('permite usar otro metodo (PUT para reemplazar una imagen)', async () => {
    const promesa = api.subirConProgreso('/usuarios/me/fototeca/fotos/f1/imagen', new FormData(), { metodo: 'PUT' })
    const xhr = XhrFalso.ultimo
    expect(xhr.metodo).toBe('PUT')
    xhr.responder(200, '{"id":"f1"}')
    await expect(promesa).resolves.toEqual({ id: 'f1' })
  })

  it('hace POST multipart a la URL de la API con cookies (withCredentials)', async () => {
    const form = new FormData()
    const promesa = api.subirConProgreso('/usuarios/me/fototeca/fotos', form)
    const xhr = XhrFalso.ultimo
    expect(xhr.metodo).toBe('POST')
    expect(xhr.url).toBe('/api/usuarios/me/fototeca/fotos')
    expect(xhr.withCredentials).toBe(true)
    expect(xhr.cuerpo).toBe(form)
    xhr.responder(201, '{"id":"f1"}')
    expect(await promesa).toEqual({ id: 'f1' })
  })

  it('informa el progreso entre 0 y 1', async () => {
    const onProgreso = vi.fn()
    const promesa = api.subirConProgreso('/x', new FormData(), { onProgreso })
    const xhr = XhrFalso.ultimo
    xhr.upload.onprogress({ lengthComputable: true, loaded: 50, total: 100 })
    xhr.upload.onprogress({ lengthComputable: true, loaded: 100, total: 100 })
    xhr.upload.onprogress({ lengthComputable: false, loaded: 1, total: 0 })
    xhr.responder(200, '{}')
    await promesa
    expect(onProgreso.mock.calls.map(([p]) => p)).toEqual([0.5, 1])
  })

  it('un 413 lanza ApiError con status y el mensaje del servidor', async () => {
    const promesa = api.subirConProgreso('/x', new FormData())
    XhrFalso.ultimo.responder(413, '{"status":413,"mensaje":"El archivo supera el tamaño máximo de 5 MB"}')
    const error = await promesa.catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(413)
    expect(error.message).toBe('El archivo supera el tamaño máximo de 5 MB')
  })

  it('un error sin cuerpo usa un mensaje genérico con el status', async () => {
    const promesa = api.subirConProgreso('/x', new FormData())
    XhrFalso.ultimo.responder(500, '')
    const error = await promesa.catch((e) => e)
    expect(error.status).toBe(500)
    expect(error.message).toContain('500')
  })

  it('un fallo de red lanza TypeError (el copy lo mapea a "sin conexión")', async () => {
    const promesa = api.subirConProgreso('/x', new FormData())
    XhrFalso.ultimo.onerror()
    await expect(promesa).rejects.toBeInstanceOf(TypeError)
  })

  it('cancelar con AbortSignal aborta la petición y rechaza con AbortError', async () => {
    const control = new AbortController()
    const promesa = api.subirConProgreso('/x', new FormData(), { signal: control.signal })
    const xhr = XhrFalso.ultimo
    control.abort()
    expect(xhr.abortado).toBe(true)
    const error = await promesa.catch((e) => e)
    expect(error.name).toBe('AbortError')
  })

  it('una señal ya abortada no envía nada', async () => {
    const control = new AbortController()
    control.abort()
    const error = await api.subirConProgreso('/x', new FormData(), { signal: control.signal }).catch((e) => e)
    expect(error.name).toBe('AbortError')
    expect(XhrFalso.ultimo?.cuerpo).toBeUndefined()
  })

  it('un 401 fuera de /auth avisa a los oyentes de alRecibir401 y lanza ApiError', async () => {
    const oyente = vi.fn()
    const baja = alRecibir401(oyente)
    const promesa = api.subirConProgreso('/usuarios/me/fototeca/fotos', new FormData())
    XhrFalso.ultimo.responder(401, '{"mensaje":"No autenticado"}')
    const error = await promesa.catch((e) => e)
    baja()
    expect(error.status).toBe(401)
    expect(oyente).toHaveBeenCalledWith('/usuarios/me/fototeca/fotos')
  })
})
