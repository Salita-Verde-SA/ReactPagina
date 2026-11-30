import { useCallback, useRef } from 'react'
import { InteraccionesFotoService } from '../services/interaccionesFotoService'

const NO_DISPONIBLE = [403, 404]

/**
 * "Me gusta" de la foto activa (optimista con reversión). Trabaja sobre el estado de `useInteraccionesFoto`
 * (`datos` + `parchar`): cambia el corazón al instante, adopta la respuesta del servidor y ante un error vuelve al
 * estado anterior y llama a `onError(error, 'dar' | 'quitar')`. Un 403/404 llama a `onNoDisponible()` (la foto ya no se
 * puede ver). `cantidad` solo existe para la dueña (el servidor no la manda a terceros) y nunca baja de cero.
 */
export function useMeGustaFoto({ duenioId, fotoId, datos, parchar, onError, onNoDisponible }) {
  const enVuelo = useRef(false)
  const alError = useRef(onError)
  const alNoDisponible = useRef(onNoDisponible)
  alError.current = onError
  alNoDisponible.current = onNoDisponible

  const meGusta = Boolean(datos?.meGusta)
  const cantidad = datos?.meGustaCantidad

  const alternar = useCallback(async () => {
    if (enVuelo.current || !datos) return null
    enVuelo.current = true
    const anterior = { meGusta: datos.meGusta, meGustaCantidad: datos.meGustaCantidad }
    const dar = !anterior.meGusta
    const delta = dar ? 1 : -1
    parchar({
      meGusta: dar,
      ...(anterior.meGustaCantidad === undefined ? {} : { meGustaCantidad: Math.max(0, anterior.meGustaCantidad + delta) }),
    })
    try {
      const respuesta = await (dar
        ? InteraccionesFotoService.darMeGusta(duenioId, fotoId)
        : InteraccionesFotoService.quitarMeGusta(duenioId, fotoId))
      if (respuesta && typeof respuesta.meGusta === 'boolean') {
        parchar((previo) => ({
          ...previo,
          meGusta: respuesta.meGusta,
          ...(typeof respuesta.cantidad === 'number' ? { meGustaCantidad: respuesta.cantidad } : {}),
        }))
      }
      return respuesta ?? true
    } catch (error) {
      parchar(anterior)
      if (NO_DISPONIBLE.includes(error?.status)) alNoDisponible.current?.()
      else alError.current?.(error, dar ? 'dar' : 'quitar')
      return null
    } finally {
      enVuelo.current = false
    }
  }, [datos, duenioId, fotoId, parchar])

  return { meGusta, cantidad, alternar }
}
