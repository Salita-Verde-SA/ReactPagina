import { useCallback, useEffect, useState } from 'react'
import { buscarEventos } from '../services/eventosService'
import { textoDeError } from '../utils/textos'

/**
 * Consulta `GET /publicaciones` con los filtros dados.
 * Aborta la petición anterior al cambiar los filtros (comparados por valor) y descarta respuestas viejas.
 * Devuelve `{ datos, cargando, error, reintentar }`.
 */
export function useEventos(filtros) {
  const clave = JSON.stringify(filtros ?? {})
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setEstado((previo) => ({ ...previo, cargando: true, error: null }))
    buscarEventos(JSON.parse(clave), { signal: controlador.signal })
      .then((datos) => {
        if (!controlador.signal.aborted) setEstado({ datos, cargando: false, error: null })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        setEstado({ datos: null, cargando: false, error: textoDeError(error, 'No se pudieron cargar los eventos') })
      })
    return () => controlador.abort()
  }, [clave, intento])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  return { ...estado, reintentar }
}
