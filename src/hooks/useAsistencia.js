import { useCallback, useEffect, useRef, useState } from 'react'
import { AsistenciaService } from '../services/asistenciaService'

const SIN_ASISTENCIA = { voy: false, oculta: false }

/**
 * Asistencia propia a un evento con acciones optimistas (patrón de `useRelacion`): el estado cambia al instante,
 * se adopta la respuesta del servidor y ante un error se vuelve al anterior. Un clic con una petición en vuelo
 * se ignora. Con `activo: false` (sin sesión) no consulta nada.
 * `onError(error, accion)` con accion `marcar` | `quitar` | `ocultar`.
 */
export function useAsistencia(eventoId, { activo = true, onError } = {}) {
  const [estado, setEstado] = useState(SIN_ASISTENCIA)
  const [listo, setListo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const enVuelo = useRef(false)
  const estadoRef = useRef(estado)
  estadoRef.current = estado
  const alError = useRef(onError)
  useEffect(() => {
    alError.current = onError
  })

  useEffect(() => {
    setEstado(SIN_ASISTENCIA)
    setListo(false)
    if (!activo || !eventoId) return undefined
    const controlador = new AbortController()
    AsistenciaService.mia(eventoId, { signal: controlador.signal })
      .then((datos) => {
        if (controlador.signal.aborted) return
        setEstado({ voy: Boolean(datos?.voy), oculta: Boolean(datos?.oculta) })
        setListo(true)
      })
      .catch(() => {
        // Sin el estado propio el botón queda en "Asistiré": marcar sigue siendo seguro (idempotente).
        if (!controlador.signal.aborted) setListo(true)
      })
    return () => controlador.abort()
  }, [eventoId, activo])

  const ejecutar = useCallback(async (accion, esperado, llamada) => {
    if (enVuelo.current) return null
    enVuelo.current = true
    const anterior = estadoRef.current
    setEstado(esperado(anterior))
    setCargando(true)
    try {
      const respuesta = await llamada()
      if (respuesta && typeof respuesta.voy === 'boolean') {
        setEstado({ voy: respuesta.voy, oculta: Boolean(respuesta.oculta) })
      }
      return respuesta ?? true
    } catch (error) {
      setEstado(anterior)
      alError.current?.(error, accion)
      return null
    } finally {
      enVuelo.current = false
      setCargando(false)
    }
  }, [])

  const alternar = useCallback(() => {
    if (enVuelo.current) return Promise.resolve(null)
    if (estado.voy) {
      return ejecutar('quitar', () => SIN_ASISTENCIA, () => AsistenciaService.quitar(eventoId))
    }
    return ejecutar('marcar', () => ({ voy: true, oculta: false }), () => AsistenciaService.marcar(eventoId))
  }, [ejecutar, estado.voy, eventoId])

  const cambiarOculta = useCallback(
    (oculta) =>
      ejecutar('ocultar', (actual) => ({ ...actual, oculta }), () => AsistenciaService.ocultar(eventoId, oculta)),
    [ejecutar, eventoId]
  )

  return { ...estado, listo, cargando, alternar, cambiarOculta }
}
