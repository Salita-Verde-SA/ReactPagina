import { useEffect, useRef, useState } from 'react'
import { usePrefiereMenosMovimiento } from './usePrefiereMenosMovimiento'

const MAX_PAGINAS = 3
const DURACION = 1500

/**
 * Lleva a la vista y resalta, una sola vez, el comentario `id` (el enlace de una notificación). Espera a que carguen
 * los comentarios; si no está en la página cargada pide las anteriores (`verAnteriores`, hasta 3 páginas) y, si no
 * aparece, se rinde sin resaltar nada (el comentario pudo borrarse). Al encontrarlo llama `alEncontrar(id)` (quien
 * lista lo lleva a la vista) y devuelve su id durante 1,5 s para que la fila muestre el brillo; con movimiento
 * reducido lo lleva a la vista pero no devuelve nada (sin brillo).
 */
export function useResaltarComentario({ id, items, hayAnteriores, cargando, cargandoMas, verAnteriores, alEncontrar }) {
  const reducido = usePrefiereMenosMovimiento()
  const [resaltado, setResaltado] = useState(null)
  const hecho = useRef(false)
  const paginas = useRef(0)
  const alEncontrarRef = useRef(alEncontrar)
  alEncontrarRef.current = alEncontrar
  const verAnterioresRef = useRef(verAnteriores)
  verAnterioresRef.current = verAnteriores
  const temporizador = useRef(0)

  useEffect(() => {
    if (!id || hecho.current || cargando || cargandoMas) return
    if (items.some((c) => c.id === id)) {
      hecho.current = true
      alEncontrarRef.current?.(id)
      if (!reducido) {
        setResaltado(id)
        temporizador.current = setTimeout(() => setResaltado(null), DURACION)
      }
      return
    }
    if (hayAnteriores && paginas.current < MAX_PAGINAS) {
      paginas.current += 1
      verAnterioresRef.current?.()
    } else if (items.length > 0 || !hayAnteriores) {
      hecho.current = true
    }
  }, [id, items, hayAnteriores, cargando, cargandoMas, reducido])

  useEffect(() => () => clearTimeout(temporizador.current), [])

  return resaltado
}
