import { describe, expect, it } from 'vitest'
import { estadoInicial } from './edicionFoto'
import { colorPromedio, hayAjustesPixel, lutCurva, procesarPixeles } from './ajustesFoto'

/** Imagen RGBA sintetica: `relleno(x, y)` devuelve [r, g, b]. */
function imagen(ancho, alto, relleno) {
  const data = new Uint8ClampedArray(ancho * alto * 4)
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      const [r, g, b] = relleno(x, y)
      const i = (y * ancho + x) * 4
      data.set([r, g, b, 255], i)
    }
  }
  return { data, width: ancho, height: alto }
}
const pixel = (img, x, y) => [...img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)]
const con = (cambio) => ({ ...estadoInicial(), ...cambio })
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b

describe('hayAjustesPixel', () => {
  it('es falso sin ajustes de pixel (los del filtro CSS no cuentan)', () => {
    expect(hayAjustesPixel(estadoInicial())).toBe(false)
    expect(hayAjustesPixel(con({ brillo: 30, contraste: -10, saturacion: 5, filtro: 'bn', zoom: 2, giro: 90 }))).toBe(false)
  })
  it('es verdadero con cualquiera de los de pixel', () => {
    for (const cambio of [{ luces: 5 }, { sombras: -5 }, { temperatura: 1 }, { tinte: -1 }, { vibrancia: 9 }, { nitidez: 1 }, { vineta: 1 }, { grano: 1 }, { curvaMedios: 3 }]) {
      expect(hayAjustesPixel(con(cambio)), JSON.stringify(cambio)).toBe(true)
    }
  })
})

describe('procesarPixeles', () => {
  it('sin ajustes no toca nada', () => {
    const img = imagen(4, 4, (x, y) => [x * 40, y * 40, 100])
    const copia = new Uint8ClampedArray(img.data)
    procesarPixeles(img, estadoInicial())
    expect([...img.data]).toEqual([...copia])
  })

  it('temperatura positiva calienta (mas rojo, menos azul) y negativa enfria', () => {
    const calido = procesarPixeles(imagen(2, 2, () => [128, 128, 128]), con({ temperatura: 60 }))
    const [r, g, b] = pixel(calido, 0, 0)
    expect(r).toBeGreaterThan(128)
    expect(b).toBeLessThan(128)
    expect(g).toBe(128)
    const frio = procesarPixeles(imagen(2, 2, () => [128, 128, 128]), con({ temperatura: -60 }))
    expect(pixel(frio, 0, 0)[0]).toBeLessThan(128)
    expect(pixel(frio, 0, 0)[2]).toBeGreaterThan(128)
  })

  it('tinte positivo tira a magenta (menos verde) y negativo a verde', () => {
    expect(pixel(procesarPixeles(imagen(1, 1, () => [128, 128, 128]), con({ tinte: 80 })), 0, 0)[1]).toBeLessThan(128)
    expect(pixel(procesarPixeles(imagen(1, 1, () => [128, 128, 128]), con({ tinte: -80 })), 0, 0)[1]).toBeGreaterThan(128)
  })

  it('sombras levanta mas lo oscuro que lo claro; luces negativas recupera mas lo claro', () => {
    const base = imagen(2, 1, (x) => (x === 0 ? [30, 30, 30] : [225, 225, 225]))
    const subida = procesarPixeles(imagen(2, 1, (x) => (x === 0 ? [30, 30, 30] : [225, 225, 225])), con({ sombras: 80 }))
    expect(pixel(subida, 0, 0)[0] - 30).toBeGreaterThan(pixel(subida, 1, 0)[0] - 225 + 5)
    const recuperada = procesarPixeles(imagen(2, 1, (x) => (x === 0 ? [30, 30, 30] : [225, 225, 225])), con({ luces: -80 }))
    expect(225 - pixel(recuperada, 1, 0)[0]).toBeGreaterThan(30 - pixel(recuperada, 0, 0)[0] + 5)
    expect(lum(pixel(base, 0, 0))).toBe(30)
  })

  it('vibrancia acentua mas los colores apagados que los saturados', () => {
    const img = imagen(2, 1, (x) => (x === 0 ? [140, 120, 110] : [250, 20, 20]))
    procesarPixeles(img, con({ vibrancia: 100 }))
    const apagado = pixel(img, 0, 0)
    const vivo = pixel(img, 1, 0)
    const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b)
    expect(sat(apagado) - 30).toBeGreaterThan(sat(vivo) - 230)
    expect(sat(apagado)).toBeGreaterThan(30)
  })

  it('la curva respeta los extremos y los puntos mueven sombras, medios y luces', () => {
    const lut = lutCurva({ sombras: 0, medios: 0, luces: 0 })
    expect(lut[0]).toBe(0)
    expect(lut[255]).toBe(255)
    expect(lut[128]).toBeGreaterThanOrEqual(127)
    expect(lut[128]).toBeLessThanOrEqual(129)
    const medios = lutCurva({ sombras: 0, medios: 40, luces: 0 })
    expect(medios[128]).toBeGreaterThan(128 + 20)
    expect(medios[0]).toBe(0)
    expect(medios[255]).toBe(255)
    const sombras = lutCurva({ sombras: -40, medios: 0, luces: 0 })
    expect(sombras[64]).toBeLessThan(64 - 15)
    const luces = lutCurva({ sombras: 0, medios: 0, luces: 40 })
    expect(luces[192]).toBeGreaterThan(192 + 15)
    // nunca se sale de 0..255 aunque se exagere
    const extremo = lutCurva({ sombras: 50, medios: -50, luces: 50 })
    expect(Math.min(...extremo)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...extremo)).toBeLessThanOrEqual(255)
  })

  it('aplicar la curva de medios aclara un gris medio', () => {
    const img = procesarPixeles(imagen(1, 1, () => [128, 128, 128]), con({ curvaMedios: 40 }))
    expect(pixel(img, 0, 0)[0]).toBeGreaterThan(150)
  })

  it('la vineta oscurece las esquinas y deja el centro', () => {
    const img = procesarPixeles(imagen(21, 21, () => [200, 200, 200]), con({ vineta: 100 }))
    expect(pixel(img, 10, 10)[0]).toBe(200)
    expect(pixel(img, 0, 0)[0]).toBeLessThan(120)
    expect(pixel(img, 0, 0)[0]).toBeLessThan(pixel(img, 5, 5)[0])
  })

  it('la vineta se centra en la region (el marco de recorte), no en el lienzo', () => {
    const img = procesarPixeles(imagen(40, 20, () => [200, 200, 200]), con({ vineta: 100 }), { region: { x: 20, y: 0, ancho: 20, alto: 20 } })
    // centro de la region = (30, 10): intacto; (0, 10) esta lejos: oscuro
    expect(pixel(img, 30, 10)[0]).toBe(200)
    expect(pixel(img, 0, 10)[0]).toBeLessThan(pixel(img, 30, 10)[0])
  })

  it('el grano es determinista, acotado y no cambia el brillo medio', () => {
    const plano = () => imagen(32, 32, () => [128, 128, 128])
    const a = procesarPixeles(plano(), con({ grano: 100 }))
    const b = procesarPixeles(plano(), con({ grano: 100 }))
    expect([...a.data]).toEqual([...b.data])
    const valores = []
    for (let i = 0; i < a.data.length; i += 4) valores.push(a.data[i])
    expect(new Set(valores).size).toBeGreaterThan(10)
    expect(Math.max(...valores)).toBeLessThanOrEqual(128 + 40)
    expect(Math.min(...valores)).toBeGreaterThanOrEqual(128 - 40)
    const media = valores.reduce((s, v) => s + v, 0) / valores.length
    expect(Math.abs(media - 128)).toBeLessThan(3)
    const poco = procesarPixeles(plano(), con({ grano: 10 }))
    const desvio = (img) => Math.max(...[...img.data].filter((_, i) => i % 4 === 0)) - Math.min(...[...img.data].filter((_, i) => i % 4 === 0))
    expect(desvio(poco)).toBeLessThan(desvio(a))
  })

  it('la nitidez aumenta el contraste del borde y no toca las zonas planas', () => {
    const borde = (x) => (x < 4 ? [100, 100, 100] : [160, 160, 160])
    const antes = imagen(8, 8, borde)
    const despues = procesarPixeles(imagen(8, 8, borde), con({ nitidez: 100 }))
    expect(pixel(despues, 3, 4)[0]).toBeLessThan(100)
    expect(pixel(despues, 4, 4)[0]).toBeGreaterThan(160)
    expect(pixel(despues, 0, 4)).toEqual(pixel(antes, 0, 4))
    expect(pixel(despues, 7, 4)).toEqual(pixel(antes, 7, 4))
  })

  it('no toca el canal alfa', () => {
    const img = imagen(2, 2, () => [90, 90, 90])
    img.data[3] = 17
    procesarPixeles(img, con({ temperatura: 50, grano: 50, vineta: 50 }))
    expect(img.data[3]).toBe(17)
  })
})

describe('colorPromedio', () => {
  it('promedia los canales de la imagen', () => {
    const img = imagen(2, 1, (x) => (x === 0 ? [200, 100, 0] : [100, 50, 20]))
    expect(colorPromedio(img)).toEqual({ r: 150, g: 75, b: 10 })
  })
})
