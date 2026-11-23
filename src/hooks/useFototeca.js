import { useCallback, useEffect, useRef, useState } from 'react'
import { FototecaService } from '../services/fototecaService'

const MAXIMO_POR_DEFECTO = 30

/**
 * Fotos de una Fototeca: la propia (`GET /me/fototeca`: título, cantidad, máximo y todas) o la de otra persona
 * (`GET /{id}/fototeca?size=30`). `estado`: `ok | prohibido (403) | noEncontrado (404) | error`. Con `iniciales`
 * (las primeras fotos que ya trajo `/secciones`) no muestra esqueleto: las dibuja y completa la lista por detrás.
 * `recargar()` vuelve a pedir sin pasar por el esqueleto (tras subir, borrar u ordenar). Con `activo: false` no consulta.
 */
export function useFototeca(usuarioId, { propia = false, activo = true, iniciales } = {}) {
  const [datos, setDatos] = useState(() => ({
    fotos: iniciales ?? [],
    titulo: null,
    titulosAlbumes: [],
    cantidad: iniciales?.length ?? 0,
    maximo: MAXIMO_POR_DEFECTO,
  }))
  const [cargando, setCargando] = useState(Boolean(activo && usuarioId && !iniciales))
  const [error, setError] = useState(null)
  const [estado, setEstado] = useState('ok')
  const vigente = useRef(0)

  const pedir = useCallback(
    async (conEsqueleto) => {
      const llamada = vigente.current + 1
      vigente.current = llamada
      if (conEsqueleto) setCargando(true)
      try {
        const respuesta = propia
          ? await FototecaService.mia()
          : await FototecaService.deUsuario(usuarioId, { size: MAXIMO_POR_DEFECTO })
        if (vigente.current !== llamada) return
        const fotos = propia ? (respuesta?.fotos ?? []) : (respuesta?.contenido ?? [])
        setDatos({
          fotos,
          titulo: propia ? (respuesta?.titulo ?? null) : null,
          titulosAlbumes: propia ? (respuesta?.titulosAlbumes ?? []) : [],
          cantidad: propia ? (respuesta?.cantidad ?? fotos.length) : (respuesta?.totalElementos ?? fotos.length),
          maximo: respuesta?.maximo ?? MAXIMO_POR_DEFECTO,
        })
        setError(null)
        setEstado('ok')
      } catch (e) {
        if (vigente.current !== llamada) return
        if (e?.status === 403 || e?.status === 404) {
          setEstado(e.status === 403 ? 'prohibido' : 'noEncontrado')
          setDatos((previo) => ({ ...previo, fotos: [], cantidad: 0 }))
          setError(null)
        } else {
          setEstado('error')
          setError(e)
        }
      } finally {
        if (vigente.current === llamada) setCargando(false)
      }
    },
    [usuarioId, propia]
  )

  useEffect(() => {
    if (!activo || !usuarioId) return undefined
    pedir(!iniciales)
    return () => {
      vigente.current += 1
    }
    // `iniciales` solo decide si hay esqueleto en la primera carga: no debe relanzar la consulta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, usuarioId, pedir])

  const recargar = useCallback(() => pedir(false), [pedir])

  return { ...datos, cargando, error, estado, recargar }
}
