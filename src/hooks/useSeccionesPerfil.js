import { useCallback, useEffect, useRef, useState } from 'react'
import { PerfilSeccionesService } from '../services/perfilSeccionesService'

/**
 * Secciones visibles de un perfil con UNA sola petición. `recargar()` vuelve a pedir sin pasar por el esqueleto
 * (por ejemplo tras guardar el orden). Un 403 (no comparte su actividad) es `prohibido`, no un error. Con
 * `activo: false` no consulta nada.
 */
export function useSeccionesPerfil(usuarioId, { activo = true } = {}) {
  const [secciones, setSecciones] = useState([])
  const [cargando, setCargando] = useState(Boolean(activo && usuarioId))
  const [error, setError] = useState(null)
  const [prohibido, setProhibido] = useState(false)
  const vigente = useRef(0)

  const pedir = useCallback(
    async (conEsqueleto) => {
      const llamada = vigente.current + 1
      vigente.current = llamada
      if (conEsqueleto) {
        setCargando(true)
        setError(null)
        setProhibido(false)
        setSecciones([])
      }
      try {
        const datos = await PerfilSeccionesService.secciones(usuarioId)
        if (vigente.current !== llamada) return
        setSecciones(datos?.secciones ?? [])
        setError(null)
        setProhibido(false)
      } catch (e) {
        if (vigente.current !== llamada) return
        if (e?.status === 403) {
          setProhibido(true)
          setSecciones([])
          setError(null)
        } else {
          setError(e)
        }
      } finally {
        if (vigente.current === llamada) setCargando(false)
      }
    },
    [usuarioId]
  )

  useEffect(() => {
    if (!activo || !usuarioId) {
      setCargando(false)
      return undefined
    }
    pedir(true)
    return () => {
      vigente.current += 1
    }
  }, [activo, usuarioId, pedir])

  const recargar = useCallback(() => pedir(false), [pedir])
  const reintentar = useCallback(() => pedir(true), [pedir])

  return { secciones, cargando, error, prohibido, recargar, reintentar }
}
