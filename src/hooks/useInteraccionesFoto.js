import { useCallback, useEffect, useRef, useState } from 'react'
import { InteraccionesFotoService } from '../services/interaccionesFotoService'

const NO_DISPONIBLE = [403, 404]

/**
 * Estado de las interacciones de la foto activa del visor (`GET .../interacciones`): `meGusta`,
 * `comentariosCerrados`, `amigosMeGusta {muestra, cantidad}` y, solo para la dueña, `meGustaCantidad` y
 * `comentarios`. Una consulta por foto, con caché por id mientras el visor esté abierto (volver a una foto no vuelve a
 * pedir). `estado`: `inactivo | cargando | ok | noDisponible (403/404) | error`. `parchar(fn)` cambia el estado
 * local y la caché (para las acciones optimistas); `cerrarComentarios(valor)` es solo de la dueña y vuelve atrás si falla.
 */
export function useInteraccionesFoto(duenioId, fotoId, { activo = true } = {}) {
  const habilitado = Boolean(activo && duenioId && fotoId)
  const cache = useRef(new Map())
  const [datos, setDatos] = useState(null)
  const [estado, setEstado] = useState(habilitado ? 'cargando' : 'inactivo')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!habilitado) {
      setEstado('inactivo')
      setDatos(null)
      return undefined
    }
    const clave = `${duenioId}/${fotoId}`
    const guardado = cache.current.get(clave)
    if (guardado) {
      setDatos(guardado)
      setEstado('ok')
      return undefined
    }
    setDatos(null)
    setEstado('cargando')
    const controlador = new AbortController()
    InteraccionesFotoService.interacciones(duenioId, fotoId, { signal: controlador.signal })
      .then((respuesta) => {
        if (controlador.signal.aborted) return
        cache.current.set(clave, respuesta)
        setDatos(respuesta)
        setEstado('ok')
      })
      .catch((e) => {
        if (controlador.signal.aborted) return
        setEstado(NO_DISPONIBLE.includes(e?.status) ? 'noDisponible' : 'error')
      })
    return () => controlador.abort()
  }, [habilitado, duenioId, fotoId, intento])

  const parchar = useCallback(
    (cambio) => {
      setDatos((previo) => {
        if (!previo) return previo
        const nuevo = typeof cambio === 'function' ? cambio(previo) : { ...previo, ...cambio }
        cache.current.set(`${duenioId}/${fotoId}`, nuevo)
        return nuevo
      })
    },
    [duenioId, fotoId]
  )

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  /** Devuelve true si se guardó. Cambia al instante y vuelve atrás si el servidor falla. */
  const cerrarComentarios = useCallback(
    async (cerrados) => {
      const anterior = datos?.comentariosCerrados ?? false
      parchar({ comentariosCerrados: cerrados })
      try {
        await InteraccionesFotoService.cerrarComentarios(fotoId, cerrados)
        return true
      } catch {
        parchar({ comentariosCerrados: anterior })
        return false
      }
    },
    [datos, fotoId, parchar]
  )

  return { estado, datos, parchar, reintentar, cerrarComentarios }
}
