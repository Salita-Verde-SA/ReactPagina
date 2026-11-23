import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.fn(() => Promise.resolve({ aceptadas: 1 }))
vi.mock('./api', () => ({ api: { post: (...args) => post(...args) }, construirUrl: (ruta) => `/api${ruta}` }))

import { MAX_COLA, agregarACola, senalDeBusqueda, senalDeFiltros, senalesService } from './senalesService'

const detalle = (id, permanencia = 'CORTA') => ({ tipo: 'VISTA_DETALLE', publicacionId: id, permanencia })
const tarjeta = (id) => ({ tipo: 'VISTA_TARJETA', publicacionId: id })

function definirNavigator(propiedad, valor) {
  Object.defineProperty(window.navigator, propiedad, { value: valor, configurable: true })
}
function quitarNavigator(propiedad) {
  delete window.navigator[propiedad]
}

describe('agregarACola (pura)', () => {
  it('no repite la misma vista de tarjeta ni de detalle del mismo evento', () => {
    let cola = agregarACola([], tarjeta('e1'))
    cola = agregarACola(cola, tarjeta('e1'))
    cola = agregarACola(cola, detalle('e1'))
    cola = agregarACola(cola, detalle('e1'))
    expect(cola).toHaveLength(2)
  })

  it('si el detalle se repite se queda con el tramo mayor', () => {
    let cola = agregarACola([], detalle('e1', 'LARGA'))
    cola = agregarACola(cola, detalle('e1', 'CORTA'))
    expect(cola).toEqual([detalle('e1', 'LARGA')])
    cola = agregarACola([detalle('e2', 'CORTA')], detalle('e2', 'MEDIA'))
    expect(cola).toEqual([detalle('e2', 'MEDIA')])
  })

  it('busquedas y filtros iguales tampoco se repiten', () => {
    let cola = agregarACola([], { tipo: 'BUSQUEDA', termino: 'techno' })
    cola = agregarACola(cola, { tipo: 'BUSQUEDA', termino: 'techno' })
    cola = agregarACola(cola, { tipo: 'BUSQUEDA', termino: 'rock' })
    cola = agregarACola(cola, { tipo: 'FILTRO', filtros: { genero: 'techno' } })
    cola = agregarACola(cola, { tipo: 'FILTRO', filtros: { genero: 'techno' } })
    expect(cola).toHaveLength(3)
  })

  it('nunca pasa del tope: descarta lo más viejo', () => {
    let cola = []
    for (let i = 0; i < MAX_COLA + 5; i++) cola = agregarACola(cola, tarjeta(`e${i}`))
    expect(cola).toHaveLength(MAX_COLA)
    expect(cola[MAX_COLA - 1].publicacionId).toBe(`e${MAX_COLA + 4}`)
    expect(cola[0].publicacionId).toBe('e5')
  })

  it('no modifica la cola original', () => {
    const original = [tarjeta('e1')]
    agregarACola(original, tarjeta('e2'))
    expect(original).toHaveLength(1)
  })
})

describe('senalDeBusqueda', () => {
  it('arma la señal con el texto recortado cuando tiene 3 o más caracteres', () => {
    expect(senalDeBusqueda('  fiesta techno ')).toEqual({ tipo: 'BUSQUEDA', termino: 'fiesta techno' })
    expect(senalDeBusqueda('abc')).toEqual({ tipo: 'BUSQUEDA', termino: 'abc' })
  })

  it('con menos de 3 caracteres, vacío o sin texto no hay señal', () => {
    expect(senalDeBusqueda('ab')).toBeNull()
    expect(senalDeBusqueda('   ')).toBeNull()
    expect(senalDeBusqueda(undefined)).toBeNull()
    expect(senalDeBusqueda(42)).toBeNull()
  })

  it('recorta a 100 caracteres', () => {
    expect(senalDeBusqueda('x'.repeat(150)).termino).toHaveLength(100)
  })
})

describe('senalDeFiltros', () => {
  it('toma solo género, tipo de lugar y localidad (nunca precio ni fechas)', () => {
    expect(
      senalDeFiltros({ genero: 'techno', tipoLugar: 'BOLICHE', localidad: 'MAIPU', precioMax: '5000', desde: '2026-12-01', q: 'x' })
    ).toEqual({ tipo: 'FILTRO', filtros: { genero: 'techno', tipoLugar: 'BOLICHE', localidad: 'MAIPU' } })
  })

  it('omite lo que no está y la localidad "todas"', () => {
    expect(senalDeFiltros({ genero: 'rock', localidad: 'TODAS' })).toEqual({ tipo: 'FILTRO', filtros: { genero: 'rock' } })
  })

  it('sin ninguno de los tres no hay señal', () => {
    expect(senalDeFiltros({ precioMax: '5000', desde: '2026-12-01' })).toBeNull()
    expect(senalDeFiltros({ localidad: 'TODAS' })).toBeNull()
    expect(senalDeFiltros(undefined)).toBeNull()
  })
})

describe('senalesService', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    post.mockClear()
    senalesService.detener()
    senalesService.configurar({ haySesion: true, pausada: false })
    senalesService.iniciar()
  })
  afterEach(() => {
    senalesService.detener()
    senalesService.configurar({ haySesion: false, pausada: false })
    quitarNavigator('doNotTrack')
    quitarNavigator('globalPrivacyControl')
    delete window.navigator.sendBeacon
    vi.useRealTimers()
  })

  describe('puertas', () => {
    it('sin sesion no encola ni envia nada', () => {
      senalesService.configurar({ haySesion: false, pausada: false })
      expect(senalesService.registrar(detalle('e1'))).toBe(false)
      vi.advanceTimersByTime(30_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('pausada no encola', () => {
      senalesService.configurar({ haySesion: true, pausada: true })
      expect(senalesService.registrar(detalle('e1'))).toBe(false)
      vi.advanceTimersByTime(30_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('con Do Not Track no encola', () => {
      definirNavigator('doNotTrack', '1')
      expect(senalesService.rastreoBloqueado()).toBe(true)
      expect(senalesService.registrar(detalle('e1'))).toBe(false)
      vi.advanceTimersByTime(30_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('con Global Privacy Control no encola', () => {
      definirNavigator('globalPrivacyControl', true)
      expect(senalesService.rastreoBloqueado()).toBe(true)
      expect(senalesService.registrar(detalle('e1'))).toBe(false)
      vi.advanceTimersByTime(30_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('doNotTrack distinto de "1" no bloquea', () => {
      definirNavigator('doNotTrack', '0')
      expect(senalesService.rastreoBloqueado()).toBe(false)
      expect(senalesService.registrar(detalle('e1'))).toBe(true)
    })

    it('al cerrar sesion se vacia la cola', () => {
      senalesService.registrar(detalle('e1'))
      senalesService.configurar({ haySesion: false, pausada: false })
      senalesService.configurar({ haySesion: true, pausada: false })
      vi.advanceTimersByTime(10_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('al pausar se vacia la cola sin enviarla', () => {
      senalesService.registrar(detalle('e1'))
      senalesService.configurar({ haySesion: true, pausada: true })
      senalesService.configurar({ haySesion: true, pausada: false })
      vi.advanceTimersByTime(10_000)
      expect(post).not.toHaveBeenCalled()
    })
  })

  describe('envio', () => {
    it('envia la cola cada 10 s con api.post y la deja vacia', () => {
      senalesService.registrar(detalle('e1', 'LARGA'))
      senalesService.registrar({ tipo: 'BUSQUEDA', termino: 'techno' })
      vi.advanceTimersByTime(9_999)
      expect(post).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(post).toHaveBeenCalledTimes(1)
      expect(post).toHaveBeenCalledWith('/senales', {
        senales: [detalle('e1', 'LARGA'), { tipo: 'BUSQUEDA', termino: 'techno' }],
      })
      vi.advanceTimersByTime(10_000)
      expect(post).toHaveBeenCalledTimes(1) // la cola quedo vacia
    })

    it('no envia nada cuando no hay senales', () => {
      vi.advanceTimersByTime(60_000)
      expect(post).not.toHaveBeenCalled()
    })

    it('envia de inmediato al llegar a 20', () => {
      for (let i = 0; i < MAX_COLA; i++) senalesService.registrar(tarjeta(`e${i}`))
      expect(post).toHaveBeenCalledTimes(1)
      expect(post.mock.calls[0][1].senales).toHaveLength(MAX_COLA)
    })

    it('un error de red no rompe ni reencola', async () => {
      post.mockRejectedValueOnce(new TypeError('sin red'))
      senalesService.registrar(detalle('e1'))
      vi.advanceTimersByTime(10_000)
      await Promise.resolve()
      vi.advanceTimersByTime(10_000)
      expect(post).toHaveBeenCalledTimes(1)
    })

    it('una tarjeta vista se registra una sola vez por sesion', () => {
      expect(senalesService.registrar(tarjeta('e1'))).toBe(true)
      vi.advanceTimersByTime(10_000)
      expect(senalesService.registrar(tarjeta('e1'))).toBe(false)
      senalesService.configurar({ haySesion: false, pausada: false })
      senalesService.configurar({ haySesion: true, pausada: false })
      expect(senalesService.registrar(tarjeta('e1'))).toBe(true)
    })
  })

  describe('al ocultar la pagina', () => {
    const ocultar = (evento) => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
      window.dispatchEvent(new Event(evento))
      document.dispatchEvent(new Event('visibilitychange'))
    }
    afterEach(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    })

    it('usa sendBeacon con un Blob JSON y deja la cola vacia', async () => {
      const sendBeacon = vi.fn(() => true)
      window.navigator.sendBeacon = sendBeacon
      senalesService.registrar(detalle('e1'))
      senalesService.registrar(tarjeta('e2'))
      senalesService.registrar({ tipo: 'BUSQUEDA', termino: 'rock' })
      ocultar('pagehide')
      expect(sendBeacon).toHaveBeenCalledTimes(1)
      const [url, blob] = sendBeacon.mock.calls[0]
      expect(url).toBe('/api/senales')
      expect(blob).toBeInstanceOf(Blob)
      expect(blob.type).toBe('application/json')
      expect(JSON.parse(await blob.text()).senales).toHaveLength(3)
      vi.advanceTimersByTime(10_000)
      expect(post).not.toHaveBeenCalled()
      expect(senalesService.enviarConBeacon()).toBe(false) // nada mas que enviar
    })

    it('tambien con visibilitychange a hidden', () => {
      const sendBeacon = vi.fn(() => true)
      window.navigator.sendBeacon = sendBeacon
      senalesService.registrar(detalle('e1'))
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
      expect(sendBeacon).toHaveBeenCalledTimes(1)
    })

    it('con la cola vacia no llama a sendBeacon', () => {
      const sendBeacon = vi.fn(() => true)
      window.navigator.sendBeacon = sendBeacon
      ocultar('pagehide')
      expect(sendBeacon).not.toHaveBeenCalled()
    })

    it('si sendBeacon no existe cae a api.post', () => {
      delete window.navigator.sendBeacon
      senalesService.registrar(detalle('e1'))
      ocultar('pagehide')
      expect(post).toHaveBeenCalledTimes(1)
    })
  })

  it('nunca usa localStorage ni sessionStorage', () => {
    const local = vi.spyOn(Storage.prototype, 'setItem')
    senalesService.registrar(detalle('e1'))
    senalesService.registrar({ tipo: 'BUSQUEDA', termino: 'techno' })
    vi.advanceTimersByTime(10_000)
    expect(local).not.toHaveBeenCalled()
    local.mockRestore()
  })
})
