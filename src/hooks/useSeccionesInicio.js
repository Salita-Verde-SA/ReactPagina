import { useEffect, useState } from 'react'
import { secciones as pedirSecciones } from '../services/inicioService'

/**
 * Secciones por categoría del inicio: una sola llamada por cambio de tipo o localidad, con aborto de la anterior.
 * No son críticas: si la API falla el resultado es una lista vacía y no se muestra ningún error.
 * `activo = false` (hay filtros extra) no consulta nada.
 */
export function useSeccionesInicio({ tipoLugar, localidad, activo = true } = {}) {
  const [estado, setEstado] = useState({ secciones: [], cargando: activo })

  useEffect(() => {
    if (!activo) {
      setEstado({ secciones: [], cargando: false })
      return undefined
    }
    const controlador = new AbortController()
    setEstado((previo) => ({ secciones: previo.secciones, cargando: true }))
    Promise.resolve()
      .then(() => pedirSecciones({ tipoLugar, localidad }, { signal: controlador.signal }))
      .then((datos) => {
        if (!controlador.signal.aborted) setEstado({ secciones: datos?.secciones ?? [], cargando: false })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        setEstado({ secciones: [], cargando: false })
      })
    return () => controlador.abort()
  }, [tipoLugar, localidad, activo])

  return activo ? estado : { secciones: [], cargando: false }
}
