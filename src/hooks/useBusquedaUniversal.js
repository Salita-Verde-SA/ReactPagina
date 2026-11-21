import { useCallback, useEffect, useState } from 'react'
import { buscarTodo } from '../services/busquedaService'
import { textoDeError } from '../utils/textos'

export const MINIMO_CARACTERES = 2

const INICIAL = { resultados: null, cargando: false, error: null }

/**
 * Resultados de la búsqueda unificada para `texto`: espera `retardoMs` sin teclear, aborta la petición anterior
 * y descarta respuestas viejas. Con menos de 2 caracteres no consulta. Devuelve `{ resultados, cargando, error, consulta, reintentar }`.
 */
export function useBusquedaUniversal(texto, { retardoMs = 250, limite = 5 } = {}) {
  const consulta = (texto ?? '').trim()
  const valida = consulta.length >= MINIMO_CARACTERES
  const [estado, setEstado] = useState(INICIAL)
  const [intento, setIntento] = useState(0)
  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  useEffect(() => {
    if (!valida) {
      setEstado(INICIAL)
      return undefined
    }
    const controlador = new AbortController()
    setEstado((previo) => ({ ...previo, cargando: true, error: null }))
    const id = setTimeout(() => {
      buscarTodo(consulta, limite, { signal: controlador.signal })
        .then((resultados) => {
          if (!controlador.signal.aborted) setEstado({ resultados, cargando: false, error: null })
        })
        .catch((error) => {
          if (controlador.signal.aborted || error?.name === 'AbortError') return
          setEstado({ resultados: null, cargando: false, error: textoDeError(error, 'No se pudo buscar') })
        })
    }, retardoMs)
    return () => {
      clearTimeout(id)
      controlador.abort()
    }
  }, [consulta, valida, retardoMs, limite, intento])

  return { ...(valida ? estado : INICIAL), consulta, reintentar }
}
