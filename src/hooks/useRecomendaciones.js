import { useEffect, useState } from 'react'
import { listarRecomendaciones } from '../services/gustosService'

/**
 * Recomendaciones del servidor para quien tiene sesión. Con `habilitado` falso no hace ninguna petición.
 * Devuelve `{ items, cargando, error }`; si falla, `items` queda vacío para que la página use su alternativa.
 */
export function useRecomendaciones(habilitado, params) {
  const clave = JSON.stringify(params ?? {})
  const [estado, setEstado] = useState({ items: [], cargando: Boolean(habilitado), error: false })

  useEffect(() => {
    if (!habilitado) {
      setEstado({ items: [], cargando: false, error: false })
      return undefined
    }
    const controlador = new AbortController()
    setEstado((previo) => ({ ...previo, cargando: true }))
    listarRecomendaciones(JSON.parse(clave), { signal: controlador.signal })
      .then((pagina) => {
        if (!controlador.signal.aborted) setEstado({ items: pagina?.contenido ?? [], cargando: false, error: false })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        setEstado({ items: [], cargando: false, error: true })
      })
    return () => controlador.abort()
  }, [habilitado, clave])

  return estado
}
