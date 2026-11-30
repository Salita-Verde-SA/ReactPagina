/**
 * Utilidades puras para reordenar listas arrastrando (editor: capas; perfil: secciones). Todo lo que depende del DOM está en
 * el hook `useReordenable`; aquí solo la aritmética, para poder probarla sin navegador.
 */

/** Copia de `lista` con el elemento de `desde` movido a `hasta`. Fuera de rango o igual devuelve la misma lista. */
export function moverIndice(lista, desde, hasta) {
  const valido = (i) => Number.isInteger(i) && i >= 0 && i < lista.length
  if (!valido(desde) || !valido(hasta) || desde === hasta) return lista
  const copia = [...lista]
  const [elemento] = copia.splice(desde, 1)
  copia.splice(hasta, 0, elemento)
  return copia
}

/** Índice de la fila cuyo centro vertical (`centros`) está más cerca del puntero `y`. */
export function indiceDestino(centros, y) {
  let mejor = 0
  let distancia = Infinity
  centros.forEach((c, i) => {
    const d = Math.abs(c - y)
    if (d < distancia) {
      distancia = d
      mejor = i
    }
  })
  return mejor
}

/** Cuánto se corre (en px) la fila `i` mientras la `desde` se arrastra hacia `hasta`; las de en medio dejan lugar. */
export function desplazamientoFila(i, desde, hasta, alto) {
  if (desde === hasta || i === desde) return 0
  if (desde < hasta && i > desde && i <= hasta) return -alto
  if (desde > hasta && i >= hasta && i < desde) return alto
  return 0
}

/** Velocidad (px por cuadro, con signo) del autoscroll al arrastrar cerca de los bordes de `caja` (`{ top, bottom }`). */
export function velocidadAutoScroll(y, caja, { borde = 40, max = 14 } = {}) {
  if (y < caja.top + borde) return -Math.min(max, Math.max(1, Math.round(((caja.top + borde - y) / borde) * max)))
  if (y > caja.bottom - borde) return Math.min(max, Math.max(1, Math.round(((y - (caja.bottom - borde)) / borde) * max)))
  return 0
}

export const anuncioMovimiento = (hasta, total) => `Movido a la posición ${hasta + 1} de ${total}`
export const anuncioTomado = (desde, total) =>
  `Elemento tomado, posición ${desde + 1} de ${total}. Usá las flechas para moverlo, Espacio o Enter para soltarlo y Escape para cancelar.`
export const anuncioSoltado = (hasta, total) => `Soltado en la posición ${hasta + 1} de ${total}`
export const anuncioCancelado = 'Movimiento cancelado'
