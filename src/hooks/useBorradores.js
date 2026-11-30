import { useCallback, useEffect, useRef, useState } from 'react'
import { BorradoresService } from '../services/borradoresService'

/**
 * Borradores propios de la Fototeca. Solo consulta con `activo` (el perfil propio): en perfiles ajenos nunca llama. Un error
 * de la consulta deja la lista vacía (la entrada simplemente no aparece) y se guarda en `error`. `recargar()` vuelve a
 * pedir sin parpadeo (tras guardar, publicar o eliminar).
 */
export function useBorradores({ activo = true } = {}) {
  const [datos, setDatos] = useState({ borradores: [], maximo: 20 })
  const [cargando, setCargando] = useState(Boolean(activo))
  const [error, setError] = useState(null)
  const vigente = useRef(0)

  const pedir = useCallback(async () => {
    const llamada = vigente.current + 1
    vigente.current = llamada
    try {
      const respuesta = await BorradoresService.listar()
      if (vigente.current !== llamada) return
      setDatos({ borradores: respuesta?.borradores ?? [], maximo: respuesta?.maximo ?? 20 })
      setError(null)
    } catch (e) {
      if (vigente.current !== llamada) return
      setDatos((previo) => ({ ...previo, borradores: [] }))
      setError(e)
    } finally {
      if (vigente.current === llamada) setCargando(false)
    }
  }, [])

  useEffect(() => {
    if (!activo) return undefined
    pedir()
    return () => {
      vigente.current += 1
    }
  }, [activo, pedir])

  return { borradores: activo ? datos.borradores : [], maximo: datos.maximo, cargando, error, recargar: pedir }
}
