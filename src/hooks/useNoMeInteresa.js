import { useCallback, useEffect, useRef, useState } from 'react'
import { PersonalizacionService } from '../services/personalizacionService'

/**
 * "No me interesa" de un evento con acción optimista: la tarjeta se retira al instante y, si el servidor falla, vuelve
 * y avisa (`onError(error, 'descartar' | 'deshacer')`). `deshacer` vuelve a mostrarla y, si falla, la deja descartada.
 * Devuelve `true` si el pedido salió bien.
 */
export function useNoMeInteresa(eventoId, { onError } = {}) {
  const [descartado, setDescartado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const enVuelo = useRef(false)
  const alError = useRef(onError)
  useEffect(() => {
    alError.current = onError
  })

  const ejecutar = useCallback(
    async (nuevoEstado, pedido, accion) => {
      if (enVuelo.current) return false
      enVuelo.current = true
      setCargando(true)
      setDescartado(nuevoEstado)
      try {
        await pedido(eventoId)
        return true
      } catch (error) {
        setDescartado(!nuevoEstado)
        alError.current?.(error, accion)
        return false
      } finally {
        enVuelo.current = false
        setCargando(false)
      }
    },
    [eventoId]
  )

  const descartar = useCallback(
    () => ejecutar(true, PersonalizacionService.noMeInteresa, 'descartar'),
    [ejecutar]
  )
  const deshacer = useCallback(
    () => ejecutar(false, PersonalizacionService.deshacerNoMeInteresa, 'deshacer'),
    [ejecutar]
  )

  return { descartado, cargando, descartar, deshacer }
}
