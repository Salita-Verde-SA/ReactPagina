import { useCallback, useEffect, useRef, useState } from 'react'
import { FototecaService } from '../services/fototecaService'

const TOPES = { maximo: 200, maximoPorAlbum: 30, maximoAlbumes: 50 }

/**
 * Álbumes de una Fototeca: la propia (`GET /me/fototeca`: título, cantidad, topes y todos los álbumes en su orden,
 * con `estado`) o la de otra persona (`GET /{id}/fototeca`: solo los que puede ver, sin `estado`). `estado`:
 * `ok | prohibido (403) | noEncontrado (404) | error`. Con `iniciales` (los álbumes que ya trajo `/secciones`) no
 * muestra esqueleto: los dibuja y completa la lista por detrás. `recargar()` vuelve a pedir sin pasar por el
 * esqueleto (tras subir, mover, borrar u ordenar). Con `activo: false` no consulta.
 */
export function useFototeca(usuarioId, { propia = false, activo = true, iniciales } = {}) {
  const [datos, setDatos] = useState(() => ({
    albumes: iniciales ?? [],
    titulo: null,
    cantidad: 0,
    ...TOPES,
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
        const respuesta = propia ? await FototecaService.mia() : await FototecaService.deUsuario(usuarioId)
        if (vigente.current !== llamada) return
        const albumes = respuesta?.albumes ?? []
        setDatos({
          albumes,
          titulo: respuesta?.titulo ?? null,
          cantidad: respuesta?.cantidad ?? albumes.reduce((suma, a) => suma + (a.cantidad ?? 0), 0),
          maximo: respuesta?.maximo ?? TOPES.maximo,
          maximoPorAlbum: respuesta?.maximoPorAlbum ?? TOPES.maximoPorAlbum,
          maximoAlbumes: respuesta?.maximoAlbumes ?? TOPES.maximoAlbumes,
        })
        setError(null)
        setEstado('ok')
      } catch (e) {
        if (vigente.current !== llamada) return
        if (e?.status === 403 || e?.status === 404) {
          setEstado(e.status === 403 ? 'prohibido' : 'noEncontrado')
          setDatos((previo) => ({ ...previo, albumes: [], cantidad: 0 }))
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
