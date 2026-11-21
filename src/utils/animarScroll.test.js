import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { easeInOutCubic, destinoAlineado, siguienteDestino, animarScroll, DURACION_SCROLL } from './animarScroll'

function contenedor(scrollLeft = 0) {
  const el = document.createElement('div')
  let pos = scrollLeft
  Object.defineProperty(el, 'scrollLeft', { get: () => pos, set: (v) => { pos = v }, configurable: true })
  el.style.scrollSnapType = 'x mandatory'
  return el
}

describe('easeInOutCubic', () => {
  it('fija los extremos y el punto medio', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 10)
  })
  it('arranca y termina lento (menos que lineal en los extremos) y es simétrica', () => {
    expect(easeInOutCubic(0.25)).toBeLessThan(0.25)
    expect(easeInOutCubic(0.75)).toBeGreaterThan(0.75)
    expect(easeInOutCubic(0.2) + easeInOutCubic(0.8)).toBeCloseTo(1, 10)
  })
  it('es monótona y se acota fuera de [0, 1]', () => {
    let previo = -1
    for (let t = 0; t <= 1; t += 0.05) {
      const v = easeInOutCubic(t)
      expect(v).toBeGreaterThanOrEqual(previo)
      previo = v
    }
    expect(easeInOutCubic(-1)).toBe(0)
    expect(easeInOutCubic(2)).toBe(1)
  })
})

describe('destinoAlineado', () => {
  const posiciones = [0, 200, 400, 600, 800]
  it('elige el punto de encaje más cercano al deseado', () => {
    expect(destinoAlineado(posiciones, 290, 800)).toBe(200)
    expect(destinoAlineado(posiciones, 310, 800)).toBe(400)
  })
  it('se acota al máximo desplazable y a 0', () => {
    expect(destinoAlineado(posiciones, 5000, 700)).toBe(700)
    expect(destinoAlineado(posiciones, 680, 700)).toBe(700)
    expect(destinoAlineado(posiciones, -50, 700)).toBe(0)
  })
  it('sin puntos de encaje usa el deseado acotado', () => {
    expect(destinoAlineado([], 300, 1000)).toBe(300)
    expect(destinoAlineado([], 3000, 1000)).toBe(1000)
  })
})

describe('siguienteDestino', () => {
  const posiciones = [0, 310, 620, 930, 1240]
  it('avanza un ancho visible alineado a una tarjeta', () => {
    expect(siguienteDestino(posiciones, 0, 620, 1000, 1)).toBe(620)
  })
  it('retrocede un ancho visible', () => {
    expect(siguienteDestino(posiciones, 930, 620, 1240, -1)).toBe(310)
  })
  it('nunca se queda quieto: si el redondeo cae donde ya está, da el siguiente punto', () => {
    expect(siguienteDestino(posiciones, 0, 100, 1240, 1)).toBe(310)
    expect(siguienteDestino(posiciones, 930, 100, 1240, -1)).toBe(620)
  })
  it('se detiene en el final y en el inicio', () => {
    expect(siguienteDestino(posiciones, 1000, 620, 1000, 1)).toBe(1000)
    expect(siguienteDestino(posiciones, 100, 620, 1000, -1)).toBe(0)
  })
})

describe('animarScroll', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('usa ~650 ms por defecto', () => {
    expect(DURACION_SCROLL).toBe(650)
  })

  it('avanza con el tiempo con easing y termina exactamente en el destino', () => {
    const el = contenedor(0)
    animarScroll(el, 300)
    vi.advanceTimersByTime(DURACION_SCROLL / 2)
    expect(el.scrollLeft).toBeGreaterThan(100)
    expect(el.scrollLeft).toBeLessThan(200)
    vi.advanceTimersByTime(DURACION_SCROLL)
    expect(el.scrollLeft).toBe(300)
  })

  it('al inicio (poco tiempo) casi no se movió: arranque suave', () => {
    const el = contenedor(0)
    animarScroll(el, 1000)
    vi.advanceTimersByTime(48)
    expect(el.scrollLeft).toBeLessThan(40)
  })

  it('desactiva el encaje durante la animación y lo restaura al terminar', () => {
    const el = contenedor(0)
    const alTerminar = vi.fn()
    animarScroll(el, 300, { alTerminar })
    expect(el.style.scrollSnapType).toBe('none')
    vi.advanceTimersByTime(DURACION_SCROLL + 50)
    expect(el.style.scrollSnapType).toBe('x mandatory')
    expect(alTerminar).toHaveBeenCalledTimes(1)
  })

  it('cancelar detiene el movimiento, restaura el encaje y no sigue avanzando', () => {
    const el = contenedor(0)
    const anim = animarScroll(el, 300)
    vi.advanceTimersByTime(200)
    anim.cancelar()
    const donde = el.scrollLeft
    expect(el.style.scrollSnapType).toBe('x mandatory')
    vi.advanceTimersByTime(1000)
    expect(el.scrollLeft).toBe(donde)
    expect(donde).toBeLessThan(300)
  })

  it('cancelar dos veces o tras terminar es inocuo', () => {
    const el = contenedor(0)
    const anim = animarScroll(el, 100)
    vi.advanceTimersByTime(DURACION_SCROLL + 50)
    anim.cancelar()
    anim.cancelar()
    expect(el.scrollLeft).toBe(100)
    expect(el.style.scrollSnapType).toBe('x mandatory')
  })

  it('con movimiento reducido salta al destino sin animar ni tocar el encaje', () => {
    const el = contenedor(0)
    const alTerminar = vi.fn()
    animarScroll(el, 450, { reducido: true, alTerminar })
    expect(el.scrollLeft).toBe(450)
    expect(el.style.scrollSnapType).toBe('x mandatory')
    expect(alTerminar).toHaveBeenCalled()
  })

  it('sin distancia que recorrer no anima', () => {
    const el = contenedor(120)
    animarScroll(el, 120)
    expect(el.style.scrollSnapType).toBe('x mandatory')
  })

  it('desde otra posición inicial interpola entre ambas (hacia atrás también)', () => {
    const el = contenedor(500)
    animarScroll(el, 100)
    vi.advanceTimersByTime(DURACION_SCROLL / 2)
    expect(el.scrollLeft).toBeGreaterThan(280)
    expect(el.scrollLeft).toBeLessThan(320)
    vi.advanceTimersByTime(DURACION_SCROLL)
    expect(el.scrollLeft).toBe(100)
  })

  it('respeta una duración personalizada', () => {
    const el = contenedor(0)
    animarScroll(el, 100, { duracion: 100 })
    vi.advanceTimersByTime(120)
    expect(el.scrollLeft).toBe(100)
  })
})
