import { useCallback, useRef, useState } from 'react'
import { FototecaService } from '../services/fototecaService'
import { prepararFoto } from '../utils/imagenFototeca'
import { textoErrorSubida } from '../utils/textos'

/**
 * Cola de subida de fotos: una a la vez (secuencial), con progreso por archivo y error por archivo mapeado a copy.
 * Nunca acepta más archivos que los `lugares` libres (`elegir` devuelve cuántos recortó). Cada foto se prepara en el
 * cliente (orientación, 2048 px, sin metadatos) antes de subir. `cancelar()` aborta la subida en curso y deja el
 * resto pendiente. `subir()` resuelve `{ subidas, fallidas }`.
 */
export function useSubidaFotos({ lugares }) {
  const [items, setItems] = useState([])
  const [subiendo, setSubiendo] = useState(false)
  const itemsRef = useRef([])
  const contador = useRef(0)
  const control = useRef(null)
  const cancelado = useRef(false)

  const poner = useCallback((siguiente) => {
    itemsRef.current = typeof siguiente === 'function' ? siguiente(itemsRef.current) : siguiente
    setItems(itemsRef.current)
  }, [])

  const cambiar = useCallback(
    (id, cambios) => poner((lista) => lista.map((i) => (i.id === id ? { ...i, ...cambios } : i))),
    [poner]
  )

  const elegir = useCallback(
    (archivos) => {
      const nuevos = [...archivos]
      const libres = Math.max(0, lugares - itemsRef.current.filter((i) => i.estado !== 'listo').length)
      const aceptados = nuevos.slice(0, libres)
      poner((lista) => [
        ...lista,
        ...aceptados.map((archivo) => ({
          id: `subida-${(contador.current += 1)}`,
          archivo,
          nombre: archivo.name,
          leyenda: '',
          estado: 'pendiente',
          progreso: 0,
          error: null,
        })),
      ])
      return nuevos.length - aceptados.length
    },
    [lugares, poner]
  )

  const ponerLeyenda = useCallback((id, leyenda) => cambiar(id, { leyenda }), [cambiar])
  const quitar = useCallback((id) => poner((lista) => lista.filter((i) => i.id !== id)), [poner])

  const subir = useCallback(async () => {
    const cola = itemsRef.current.filter((i) => i.estado === 'pendiente' || i.estado === 'error')
    if (cola.length === 0) return { subidas: 0, fallidas: 0 }
    cancelado.current = false
    setSubiendo(true)
    let subidas = 0
    let fallidas = 0
    for (const item of cola) {
      if (cancelado.current) break
      cambiar(item.id, { estado: 'subiendo', progreso: 0, error: null })
      control.current = new AbortController()
      try {
        const preparada = await prepararFoto(item.archivo)
        await FototecaService.subir(preparada, item.leyenda.trim(), {
          signal: control.current.signal,
          onProgreso: (p) => cambiar(item.id, { progreso: p }),
        })
        cambiar(item.id, { estado: 'listo', progreso: 1 })
        subidas += 1
      } catch (e) {
        if (e?.name === 'AbortError') {
          cambiar(item.id, { estado: 'pendiente', progreso: 0 })
          break
        }
        cambiar(item.id, { estado: 'error', progreso: 0, error: textoErrorSubida(e) })
        fallidas += 1
      }
    }
    control.current = null
    setSubiendo(false)
    return { subidas, fallidas }
  }, [cambiar])

  const cancelar = useCallback(() => {
    cancelado.current = true
    control.current?.abort()
  }, [])

  return { items, subiendo, elegir, ponerLeyenda, quitar, subir, cancelar }
}
