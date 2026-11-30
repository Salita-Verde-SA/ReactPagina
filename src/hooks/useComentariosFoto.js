import { useCallback, useEffect, useRef, useState } from 'react'
import { InteraccionesFotoService } from '../services/interaccionesFotoService'
import { enOrdenDeLectura } from '../utils/interaccionesFoto'

const POR_PAGINA = 20
const NO_DISPONIBLE = [403, 404]

/**
 * Comentarios de una foto de la Fototeca. El servidor manda los más nuevos primero con un cursor `siguiente`; acá se
 * leen de arriba hacia abajo (`items`, más viejo primero) y `verAnteriores()` antepone la página siguiente. Con
 * `activo: false` no consulta. `publicar(texto)` agrega al final y propaga el error (409 marca `cerrados`, 429 y 400
 * los muestra quien llama); `borrar(id)` saca el comentario al instante y lo repone si falla (devuelve true/false).
 */
export function useComentariosFoto(duenioId, fotoId, { activo = true } = {}) {
  const habilitado = Boolean(activo && duenioId && fotoId)
  const [items, setItems] = useState([])
  const [siguiente, setSiguiente] = useState(null)
  const [cerrados, setCerrados] = useState(false)
  const [cargando, setCargando] = useState(habilitado)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState(null)
  const [noDisponible, setNoDisponible] = useState(false)
  const [intento, setIntento] = useState(0)
  const vigente = useRef(0)
  const itemsActuales = useRef(items)
  itemsActuales.current = items

  useEffect(() => {
    if (!habilitado) return undefined
    const llamada = ++vigente.current
    setCargando(true)
    setError(null)
    setNoDisponible(false)
    setItems([])
    setSiguiente(null)
    InteraccionesFotoService.comentarios(duenioId, fotoId, { size: POR_PAGINA })
      .then((pagina) => {
        if (vigente.current !== llamada) return
        setItems(enOrdenDeLectura(pagina?.contenido))
        setSiguiente(pagina?.siguiente ?? null)
        setCerrados(Boolean(pagina?.cerrados))
      })
      .catch((e) => {
        if (vigente.current !== llamada) return
        if (NO_DISPONIBLE.includes(e?.status)) setNoDisponible(true)
        else setError(e)
      })
      .finally(() => vigente.current === llamada && setCargando(false))
    return () => {
      vigente.current++
    }
  }, [habilitado, duenioId, fotoId, intento])

  const verAnteriores = useCallback(async () => {
    if (!siguiente || cargandoMas) return
    const llamada = vigente.current
    setCargandoMas(true)
    try {
      const pagina = await InteraccionesFotoService.comentarios(duenioId, fotoId, { size: POR_PAGINA, antesDe: siguiente })
      if (vigente.current !== llamada) return
      setItems((previos) => [...enOrdenDeLectura(pagina?.contenido), ...previos])
      setSiguiente(pagina?.siguiente ?? null)
    } catch (e) {
      if (vigente.current === llamada) setError(e)
    } finally {
      setCargandoMas(false)
    }
  }, [siguiente, cargandoMas, duenioId, fotoId])

  const publicar = useCallback(
    async (texto) => {
      try {
        const creado = await InteraccionesFotoService.comentar(duenioId, fotoId, texto)
        setItems((previos) => [...previos, creado])
        return creado
      } catch (e) {
        if (e?.status === 409) setCerrados(true)
        throw e
      }
    },
    [duenioId, fotoId]
  )

  const borrar = useCallback(
    async (comentarioId) => {
      const anteriores = itemsActuales.current
      setItems((previos) => previos.filter((c) => c.id !== comentarioId))
      try {
        await InteraccionesFotoService.borrarComentario(duenioId, fotoId, comentarioId)
        return true
      } catch {
        setItems(anteriores)
        return false
      }
    },
    [duenioId, fotoId]
  )

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  return { items, hayAnteriores: Boolean(siguiente), cerrados, cargando, cargandoMas, error, noDisponible, verAnteriores, publicar, borrar, reintentar }
}
