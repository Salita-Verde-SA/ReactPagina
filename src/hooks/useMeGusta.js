import { useCallback, useEffect, useRef, useState } from 'react'
import { AsistenciaService } from '../services/asistenciaService'

/**
 * "Me gusta" de un evento con conteo y acción optimistas: cambia al instante (±1, nunca bajo cero), adopta la
 * respuesta del servidor y ante un error vuelve al estado anterior. `likesIniciales` es el conteo que ya trae el
 * evento. Con `activo: false` (sin sesión) no consulta nada. `onError(error, accion)`: `dar` | `quitar`.
 */
export function useMeGusta(eventoId, { activo = true, likesIniciales = 0, onError } = {}) {
  const [estado, setEstado] = useState({ meGusta: false, likes: Number(likesIniciales) || 0 })
  const [listo, setListo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const enVuelo = useRef(false)
  const alError = useRef(onError)
  useEffect(() => {
    alError.current = onError
  })

  useEffect(() => {
    setEstado({ meGusta: false, likes: Number(likesIniciales) || 0 })
    setListo(false)
    if (!activo || !eventoId) return undefined
    const controlador = new AbortController()
    AsistenciaService.meGusta(eventoId, { signal: controlador.signal })
      .then((datos) => {
        if (controlador.signal.aborted) return
        setEstado({ meGusta: Boolean(datos?.meGusta), likes: Number(datos?.likes) || 0 })
        setListo(true)
      })
      .catch(() => !controlador.signal.aborted && setListo(true))
    return () => controlador.abort()
    // likesIniciales solo siembra el valor al cambiar de evento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId, activo])

  const alternar = useCallback(async () => {
    if (enVuelo.current) return null
    enVuelo.current = true
    const anterior = estado
    const dar = !anterior.meGusta
    setEstado({ meGusta: dar, likes: Math.max(0, anterior.likes + (dar ? 1 : -1)) })
    setCargando(true)
    try {
      const respuesta = await (dar ? AsistenciaService.darMeGusta(eventoId) : AsistenciaService.quitarMeGusta(eventoId))
      if (respuesta && typeof respuesta.meGusta === 'boolean') {
        setEstado({ meGusta: respuesta.meGusta, likes: Number(respuesta.likes) || 0 })
      }
      return respuesta ?? true
    } catch (error) {
      setEstado(anterior)
      alError.current?.(error, dar ? 'dar' : 'quitar')
      return null
    } finally {
      enVuelo.current = false
      setCargando(false)
    }
  }, [estado, eventoId])

  return { ...estado, listo, cargando, alternar }
}
