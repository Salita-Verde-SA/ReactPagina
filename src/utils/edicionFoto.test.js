import { describe, expect, it } from 'vitest'
import {
  ASPECTO,
  SALIDA,
  ANGULO_MAXIMO,
  ZOOM_MAXIMO,
  dimensionesGiradas,
  espejar,
  estadoInicial,
  filtroCss,
  girar,
  hayCambios,
  matrizExportacion,
  matrizVista,
  mover,
  normalizarRecorte,
  recorteParaAspecto,
  rectRecorte,
} from './edicionFoto'

const aplicar = ([a, b, c, d, e, f], x, y) => ({ x: a * x + c * y + e, y: b * x + d * y + f })
const cerca = (obtenido, esperado) => {
  expect(obtenido.x).toBeCloseTo(esperado.x, 6)
  expect(obtenido.y).toBeCloseTo(esperado.y, 6)
}

describe('constantes', () => {
  it('la salida es 1080x1350 y respeta 4:5', () => {
    expect(SALIDA).toEqual({ ancho: 1080, alto: 1350 })
    expect(SALIDA.ancho / SALIDA.alto).toBeCloseTo(ASPECTO, 10)
  })
})

describe('dimensionesGiradas', () => {
  it('intercambia lados a 90 y 270', () => {
    expect(dimensionesGiradas(400, 300, 0)).toEqual({ ancho: 400, alto: 300 })
    expect(dimensionesGiradas(400, 300, 90)).toEqual({ ancho: 300, alto: 400 })
    expect(dimensionesGiradas(400, 300, 180)).toEqual({ ancho: 400, alto: 300 })
    expect(dimensionesGiradas(400, 300, 270)).toEqual({ ancho: 300, alto: 400 })
  })
})

describe('recorteParaAspecto', () => {
  it('en una imagen horizontal el marco ocupa todo el alto, centrado', () => {
    const r = recorteParaAspecto(4000, 3000, { zoom: 1, cx: 0.5, cy: 0.5 })
    expect(r.alto).toBeCloseTo(3000, 6)
    expect(r.ancho).toBeCloseTo(2400, 6)
    expect(r.x).toBeCloseTo(800, 6)
    expect(r.y).toBeCloseTo(0, 6)
  })
  it('en una imagen vertical y angosta ocupa todo el ancho', () => {
    const r = recorteParaAspecto(600, 2000, { zoom: 1, cx: 0.5, cy: 0.5 })
    expect(r.ancho).toBeCloseTo(600, 6)
    expect(r.alto).toBeCloseTo(750, 6)
    expect(r.y).toBeCloseTo(625, 6)
  })
  it('siempre es 4:5 y el zoom lo achica', () => {
    for (const [w, h, zoom] of [[4000, 3000, 1], [4000, 3000, 2.5], [900, 1600, 3], [1000, 1000, 1.7]]) {
      const r = recorteParaAspecto(w, h, { zoom, cx: 0.5, cy: 0.5 })
      expect(r.ancho / r.alto).toBeCloseTo(ASPECTO, 6)
    }
    const uno = recorteParaAspecto(4000, 3000, { zoom: 1, cx: 0.5, cy: 0.5 })
    const dos = recorteParaAspecto(4000, 3000, { zoom: 2, cx: 0.5, cy: 0.5 })
    expect(dos.ancho).toBeCloseTo(uno.ancho / 2, 6)
  })
  it('nunca se sale de la imagen aunque el centro pedido este afuera', () => {
    const r = recorteParaAspecto(4000, 3000, { zoom: 2, cx: 2, cy: -1 })
    expect(r.x + r.ancho).toBeCloseTo(4000, 6)
    expect(r.y).toBeCloseTo(0, 6)
    const l = recorteParaAspecto(4000, 3000, { zoom: 2, cx: -3, cy: 9 })
    expect(l.x).toBeCloseTo(0, 6)
    expect(l.y + l.alto).toBeCloseTo(3000, 6)
  })
  it('acota el zoom entre 1 y el maximo', () => {
    expect(recorteParaAspecto(4000, 3000, { zoom: 0.2, cx: 0.5, cy: 0.5 }).alto).toBeCloseTo(3000, 6)
    expect(recorteParaAspecto(4000, 3000, { zoom: 99, cx: 0.5, cy: 0.5 }).alto).toBeCloseTo(3000 / ZOOM_MAXIMO, 6)
  })
})

describe('rectRecorte y normalizarRecorte', () => {
  it('usa las dimensiones ya giradas', () => {
    const e = { ...estadoInicial(), giro: 90 }
    const r = rectRecorte(4000, 3000, e)
    // girada: 3000 x 4000, vertical: ancho completo
    expect(r.ancho).toBeCloseTo(3000, 6)
    expect(r.alto).toBeCloseTo(3750, 6)
  })
  it('deja el centro dentro de lo posible', () => {
    const n = normalizarRecorte(4000, 3000, { ...estadoInicial(), zoom: 2, cx: 5, cy: -5 })
    const r = rectRecorte(4000, 3000, n)
    expect(r.x + r.ancho).toBeCloseTo(4000, 6)
    expect(r.y).toBeCloseTo(0, 6)
    expect(n.cx).toBeLessThanOrEqual(1)
    expect(n.cy).toBeGreaterThanOrEqual(0)
  })
})

describe('mover', () => {
  it('desplaza el centro en fracciones de la imagen y lo acota', () => {
    const base = { ...estadoInicial(), zoom: 2 }
    const m = mover(4000, 3000, base, 0.1, 0)
    expect(m.cx).toBeGreaterThan(0.5)
    const tope = mover(4000, 3000, base, 5, 5)
    const r = rectRecorte(4000, 3000, tope)
    expect(r.x + r.ancho).toBeCloseTo(4000, 6)
    expect(r.y + r.alto).toBeCloseTo(3000, 6)
  })
  it('sin zoom un marco que ocupa todo el alto no se mueve en vertical', () => {
    const m = mover(4000, 3000, estadoInicial(), 0, 0.3)
    expect(rectRecorte(4000, 3000, m).y).toBeCloseTo(0, 6)
  })
})

describe('girar y espejar', () => {
  it('suma o resta 90 y vuelve a 0 tras cuatro vueltas', () => {
    let e = estadoInicial()
    e = girar(e, 1)
    expect(e.giro).toBe(90)
    e = girar(girar(girar(e, 1), 1), 1)
    expect(e.giro).toBe(0)
    expect(girar(estadoInicial(), -1).giro).toBe(270)
  })
  it('al girar vuelve el marco al centro con zoom 1', () => {
    const e = girar({ ...estadoInicial(), zoom: 3, cx: 0.9, cy: 0.1 }, 1)
    expect(e).toMatchObject({ zoom: 1, cx: 0.5, cy: 0.5 })
  })
  it('espejar alterna', () => {
    expect(espejar(estadoInicial()).espejo).toBe(true)
    expect(espejar(espejar(estadoInicial())).espejo).toBe(false)
  })
})

describe('matrizExportacion', () => {
  it('sin giro: la esquina del recorte va al origen y la opuesta al final de la salida', () => {
    const e = estadoInicial()
    const r = rectRecorte(4000, 3000, e)
    const m = matrizExportacion(4000, 3000, e)
    cerca(aplicar(m, r.x, r.y), { x: 0, y: 0 })
    cerca(aplicar(m, r.x + r.ancho, r.y + r.alto), { x: SALIDA.ancho, y: SALIDA.alto })
  })
  it('giro 90 horario: el vertice superior izquierdo del original queda arriba a la derecha', () => {
    const e = { ...estadoInicial(), giro: 90 }
    const m = matrizExportacion(400, 300, e)
    const r = rectRecorte(400, 300, e)
    // girada: 300 x 400, el (0,0) original cae en (300,0)
    cerca(aplicar(m, 0, 0), { x: (300 - r.x) * (SALIDA.ancho / r.ancho), y: (0 - r.y) * (SALIDA.alto / r.alto) })
    // y el (400,0) original, que era arriba a la derecha, queda abajo a la derecha (300,400)
    cerca(aplicar(m, 400, 0), { x: (300 - r.x) * (SALIDA.ancho / r.ancho), y: (400 - r.y) * (SALIDA.alto / r.alto) })
  })
  it('cualquier giro manda el centro de la imagen al centro de la salida', () => {
    for (const giro of [0, 90, 180, 270]) {
      const m = matrizExportacion(400, 300, { ...estadoInicial(), giro })
      cerca(aplicar(m, 200, 150), { x: SALIDA.ancho / 2, y: SALIDA.alto / 2 })
    }
  })
  it('espejo: un punto a la izquierda del centro termina a la derecha', () => {
    const normal = aplicar(matrizExportacion(400, 300, estadoInicial()), 100, 150)
    const espejado = aplicar(matrizExportacion(400, 300, espejar(estadoInicial())), 100, 150)
    expect(normal.x + espejado.x).toBeCloseTo(SALIDA.ancho, 6)
    expect(normal.y).toBeCloseTo(espejado.y, 6)
  })
  it('el zoom agranda: el mismo punto se aleja del centro', () => {
    const base = aplicar(matrizExportacion(4000, 3000, estadoInicial()), 2400, 1500)
    const zoom = aplicar(matrizExportacion(4000, 3000, { ...estadoInicial(), zoom: 2 }), 2400, 1500)
    expect(zoom.x - SALIDA.ancho / 2).toBeCloseTo((base.x - SALIDA.ancho / 2) * 2, 6)
  })
  it('una imagen mas chica que la salida se agranda (escala > 1)', () => {
    const [a, , , d] = matrizExportacion(200, 250, estadoInicial())
    expect(a).toBeCloseTo(5.4, 6)
    expect(d).toBeCloseTo(5.4, 6)
  })
})

describe('filtroCss', () => {
  it('sin cambios es "none"', () => {
    expect(filtroCss(estadoInicial())).toBe('none')
  })
  it('los ajustes de -50 a +50 van de 0,5 a 1,5', () => {
    expect(filtroCss({ ...estadoInicial(), brillo: 50 })).toBe('brightness(1.5)')
    expect(filtroCss({ ...estadoInicial(), contraste: -50 })).toBe('contrast(0.5)')
    expect(filtroCss({ ...estadoInicial(), saturacion: 20 })).toBe('saturate(1.2)')
  })
  it('acota ajustes fuera de rango', () => {
    expect(filtroCss({ ...estadoInicial(), brillo: 500 })).toBe('brightness(1.5)')
    expect(filtroCss({ ...estadoInicial(), brillo: -500 })).toBe('brightness(0.5)')
  })
  it('un preset se combina con los ajustes y uno desconocido se ignora', () => {
    expect(filtroCss({ ...estadoInicial(), filtro: 'bn' })).toContain('grayscale(1)')
    const combinado = filtroCss({ ...estadoInicial(), filtro: 'calido', brillo: 10 })
    expect(combinado).toContain('sepia')
    expect(combinado).toContain('brightness(1.1)')
    expect(filtroCss({ ...estadoInicial(), filtro: 'inexistente' })).toBe('none')
  })
})

describe('hayCambios', () => {
  it('detecta cualquier modificacion', () => {
    expect(hayCambios(estadoInicial())).toBe(false)
    for (const cambio of [{ giro: 90 }, { espejo: true }, { zoom: 1.5 }, { cx: 0.3 }, { brillo: 1 }, { filtro: 'bn' }]) {
      expect(hayCambios({ ...estadoInicial(), ...cambio })).toBe(true)
    }
  })
})

describe('matrizVista', () => {
  it('lleva la imagen girada completa a un lienzo de vista escalado', () => {
    const e = { ...estadoInicial(), giro: 90 }
    // 400x300 girada = 300x400; a escala 0,5 llena 150x200
    const m = matrizVista(400, 300, e, 0.5)
    cerca(aplicar(m, 0, 0), { x: 150, y: 0 })
    cerca(aplicar(m, 400, 300), { x: 0, y: 200 })
  })
  it('el espejo invierte horizontalmente la vista', () => {
    const normal = aplicar(matrizVista(400, 300, estadoInicial(), 1), 100, 50)
    const espejado = aplicar(matrizVista(400, 300, espejar(estadoInicial()), 1), 100, 50)
    expect(normal.x + espejado.x).toBeCloseTo(400, 6)
    expect(normal.y).toBeCloseTo(espejado.y, 6)
  })
})

/** Las 4 esquinas del marco, vistas en la imagen girada SIN enderezar, deben caer dentro de ella. */
function esquinasDentro(ancho, alto, estado, tolerancia = 1e-3) {
  const r = rectRecorte(ancho, alto, estado)
  const g = dimensionesGiradas(ancho, alto, estado.giro)
  const t = (estado.angulo * Math.PI) / 180
  const cx = g.ancho / 2
  const cy = g.alto / 2
  return [
    [r.x, r.y],
    [r.x + r.ancho, r.y],
    [r.x, r.y + r.alto],
    [r.x + r.ancho, r.y + r.alto],
  ].every(([qx, qy]) => {
    const u = qx - cx
    const v = qy - cy
    const px = u * Math.cos(t) + v * Math.sin(t)
    const py = -u * Math.sin(t) + v * Math.cos(t)
    return Math.abs(px) <= g.ancho / 2 + tolerancia && Math.abs(py) <= g.alto / 2 + tolerancia
  })
}

describe('enderezar (angulo)', () => {
  it('el maximo es 15 grados y por defecto no hay angulo', () => {
    expect(ANGULO_MAXIMO).toBe(15)
    expect(estadoInicial().angulo).toBe(0)
  })

  it('con angulo el marco sigue 4:5, es mas chico y queda dentro de la imagen rotada', () => {
    const plano = rectRecorte(4000, 3000, estadoInicial())
    for (const angulo of [3, 7.5, 15, -3, -15]) {
      const e = { ...estadoInicial(), angulo }
      const r = rectRecorte(4000, 3000, e)
      expect(r.ancho / r.alto).toBeCloseTo(ASPECTO, 6)
      expect(r.ancho).toBeLessThan(plano.ancho)
      expect(esquinasDentro(4000, 3000, e), `angulo ${angulo}`).toBe(true)
    }
  })

  it('cuanto mas angulo, mas chico, y es simetrico para +/-', () => {
    const tam = (angulo) => rectRecorte(4000, 3000, { ...estadoInicial(), angulo }).ancho
    expect(tam(10)).toBeLessThan(tam(5))
    expect(tam(5)).toBeLessThan(tam(0))
    expect(tam(-8)).toBeCloseTo(tam(8), 6)
  })

  it('acota el angulo a 15 grados', () => {
    const e = rectRecorte(4000, 3000, { ...estadoInicial(), angulo: 40 })
    const t = rectRecorte(4000, 3000, { ...estadoInicial(), angulo: 15 })
    expect(e.ancho).toBeCloseTo(t.ancho, 6)
  })

  it('mover con angulo nunca saca el marco de la imagen', () => {
    for (const angulo of [12, -12]) {
      const base = { ...estadoInicial(), angulo, zoom: 1.5 }
      for (const [dx, dy] of [[5, 5], [-5, 5], [5, -5], [-5, -5], [0.2, 0]]) {
        const m = mover(4000, 3000, base, dx, dy)
        expect(esquinasDentro(4000, 3000, m), `angulo ${angulo} d ${dx},${dy}`).toBe(true)
      }
    }
  })

  it('el zoom con angulo parte del tamano maximo valido', () => {
    const e = { ...estadoInicial(), angulo: 10 }
    const uno = rectRecorte(4000, 3000, e)
    const dos = rectRecorte(4000, 3000, { ...e, zoom: 2 })
    expect(dos.ancho).toBeCloseTo(uno.ancho / 2, 6)
  })

  it('la matriz de exportacion con angulo manda el centro de la imagen al centro de la salida', () => {
    for (const angulo of [-15, 6, 15]) {
      const m = matrizExportacion(400, 300, { ...estadoInicial(), angulo })
      cerca(aplicar(m, 200, 150), { x: SALIDA.ancho / 2, y: SALIDA.alto / 2 })
    }
  })

  it('angulo positivo gira horario: un punto a la derecha del centro baja', () => {
    const sin = aplicar(matrizExportacion(400, 300, estadoInicial()), 300, 150)
    const con = aplicar(matrizExportacion(400, 300, { ...estadoInicial(), angulo: 10 }), 300, 150)
    expect(con.y).toBeGreaterThan(sin.y)
  })

  it('la matriz de vista con angulo conserva el centro', () => {
    const m = matrizVista(400, 300, { ...estadoInicial(), angulo: 9 }, 0.5)
    cerca(aplicar(m, 200, 150), { x: 100, y: 75 })
  })

  it('girar 90 conserva el angulo pero recentra el marco', () => {
    const g = girar({ ...estadoInicial(), angulo: 5, zoom: 2, cx: 0.9 }, 1)
    expect(g).toMatchObject({ angulo: 5, zoom: 1, cx: 0.5, cy: 0.5 })
  })

  it('hayCambios detecta el angulo y los ajustes nuevos', () => {
    for (const cambio of [{ angulo: 1 }, { grano: 5 }, { curvaLuces: 3 }, { temperatura: -2 }]) {
      expect(hayCambios({ ...estadoInicial(), ...cambio })).toBe(true)
    }
  })
})

describe('capas y marco en el estado', () => {
  it('por defecto no hay capas ni marco y no cuentan como cambio', () => {
    const e = estadoInicial()
    expect(e.capas).toEqual([])
    expect(e.marco).toBe('ninguno')
    expect(hayCambios(e)).toBe(false)
    expect(hayCambios({ ...e, capas: [] })).toBe(false)
  })

  it('una capa o un marco si cuentan', () => {
    expect(hayCambios({ ...estadoInicial(), capas: [{ id: 'a' }] })).toBe(true)
    expect(hayCambios({ ...estadoInicial(), marco: 'polaroid' })).toBe(true)
  })

  it('cada estadoInicial tiene su propia lista (no se comparte)', () => {
    expect(estadoInicial().capas).not.toBe(estadoInicial().capas)
  })
})
