import { useEffect, useState } from 'react'
import { buscarEventos } from '../services/eventosService'

/**
 * Total de eventos que devolvería la búsqueda con `filtros` (usa `totalElementos` con `size=1`),
 * con retardo (debounce) para no pedir en cada cambio. Solo consulta mientras `activo` es true.
 * Devuelve `{ total, cargando }` (`total` null si no hay dato o falló).
 */
export function useConteoEventos(filtros, activo, retardoMs = 350) {
  const clave = JSON.stringify(filtros ?? {})
  const [estado, setEstado] = useState({ total: null, cargando: false })

  useEffect(() => {
    if (!activo) return undefined
    let vigente = true
    setEstado((previo) => ({ ...previo, cargando: true }))
    const id = setTimeout(() => {
      Promise.resolve()
        .then(() => buscarEventos({ ...JSON.parse(clave), size: 1 }))
        .then((pagina) => vigente && setEstado({ total: pagina?.totalElementos ?? null, cargando: false }))
        .catch(() => vigente && setEstado({ total: null, cargando: false }))
    }, retardoMs)
    return () => {
      vigente = false
      clearTimeout(id)
    }
  }, [clave, activo, retardoMs])

  return estado
}
