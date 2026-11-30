import { useCallback, useEffect, useRef, useState } from 'react'
import { FototecaService } from '../services/fototecaService'

/**
 * Un álbum con todas sus fotos: el propio (`GET /me/fototeca/albumes/{id}`) o el de otra persona
 * (`GET /{id}/fototeca/albumes/{albumId}`). `estado`: `ok | prohibido (403) | noEncontrado (404) | error`. `recargar()`
 * vuelve a pedir sin esqueleto; `parchar(fn)` cambia el álbum local al instante (optimista: el que llama recarga o
 * revierte si el servidor falla). Sin `albumId` no consulta.
 */
export function useAlbum(usuarioId, albumId, { propio = false } = {}) {
  const [album, setAlbum] = useState(null)
  const [cargando, setCargando] = useState(Boolean(albumId))
  const [error, setError] = useState(null)
  const [estado, setEstado] = useState('ok')
  const vigente = useRef(0)

  const pedir = useCallback(
    async (conEsqueleto) => {
      if (!albumId) return
      const llamada = vigente.current + 1
      vigente.current = llamada
      if (conEsqueleto) setCargando(true)
      try {
        const respuesta = propio ? await FototecaService.albumPropio(albumId) : await FototecaService.albumDeUsuario(usuarioId, albumId)
        if (vigente.current !== llamada) return
        setAlbum(respuesta ?? null)
        setError(null)
        setEstado('ok')
      } catch (e) {
        if (vigente.current !== llamada) return
        if (e?.status === 403 || e?.status === 404) {
          setEstado(e.status === 403 ? 'prohibido' : 'noEncontrado')
          setAlbum(null)
          setError(null)
        } else {
          setEstado('error')
          setError(e)
        }
      } finally {
        if (vigente.current === llamada) setCargando(false)
      }
    },
    [usuarioId, albumId, propio]
  )

  useEffect(() => {
    if (!albumId) return undefined
    pedir(true)
    return () => {
      vigente.current += 1
    }
  }, [albumId, pedir])

  const recargar = useCallback(() => pedir(false), [pedir])
  const parchar = useCallback((fn) => setAlbum((previo) => (previo ? fn(previo) : previo)), [])

  return { album, cargando, error, estado, recargar, parchar }
}
