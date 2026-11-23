import { useCallback, useEffect, useRef, useState } from 'react'
import { dejarDeSeguirLugar, relacionLugar, seguirLugar } from '../services/lugaresService'

/**
 * Seguir un lugar con conteo y acción optimistas: cambia al instante (±1, nunca bajo cero), adopta la respuesta del
 * servidor y ante un error vuelve al estado anterior. `seguidoresIniciales` es el conteo público que ya trae el
 * lugar. Con `activo: false` (sin sesión) no consulta nada. `onError(error, accion)`: `seguir` | `dejar`.
 */
export function useSeguirLugar(lugarId, { activo = true, seguidoresIniciales = 0, onError } = {}) {
  const [estado, setEstado] = useState({ siguiendo: false, seguidores: Number(seguidoresIniciales) || 0 })
  const [listo, setListo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const enVuelo = useRef(false)
  const alError = useRef(onError)
  useEffect(() => {
    alError.current = onError
  })

  useEffect(() => {
    setEstado({ siguiendo: false, seguidores: Number(seguidoresIniciales) || 0 })
    setListo(false)
    if (!activo || !lugarId) return undefined
    const controlador = new AbortController()
    Promise.resolve()
      .then(() => relacionLugar(lugarId, { signal: controlador.signal }))
      .then((datos) => {
        if (controlador.signal.aborted) return
        setEstado({ siguiendo: Boolean(datos?.siguiendo), seguidores: Number(datos?.seguidores) || 0 })
        setListo(true)
      })
      .catch(() => !controlador.signal.aborted && setListo(true))
    return () => controlador.abort()
    // seguidoresIniciales solo siembra el valor al cambiar de lugar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lugarId, activo])

  const alternar = useCallback(async () => {
    if (enVuelo.current) return null
    enVuelo.current = true
    const anterior = estado
    const seguir = !anterior.siguiendo
    setEstado({ siguiendo: seguir, seguidores: Math.max(0, anterior.seguidores + (seguir ? 1 : -1)) })
    setCargando(true)
    try {
      const respuesta = await (seguir ? seguirLugar(lugarId) : dejarDeSeguirLugar(lugarId))
      if (respuesta && typeof respuesta.siguiendo === 'boolean') {
        setEstado({ siguiendo: respuesta.siguiendo, seguidores: Number(respuesta.seguidores) || 0 })
      }
      return respuesta ?? true
    } catch (error) {
      setEstado(anterior)
      alError.current?.(error, seguir ? 'seguir' : 'dejar')
      return null
    } finally {
      enVuelo.current = false
      setCargando(false)
    }
  }, [estado, lugarId])

  return { ...estado, listo, cargando, alternar }
}
