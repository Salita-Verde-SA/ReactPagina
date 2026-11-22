import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Lista paginada con "Ver más". `cargar(pagina)` devuelve `{ contenido, pagina, totalPaginas }` (PaginaResponse).
 * Al cambiar `clave` se reinicia. `quitar(fn)` saca ítems ya cargados (p. ej. tras aceptar una solicitud).
 */
export function usePaginada(cargar, clave) {
  const [items, setItems] = useState([])
  const [pagina, setPagina] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)
  const cargarRef = useRef(cargar)
  useEffect(() => {
    cargarRef.current = cargar
  })

  useEffect(() => {
    let vigente = true
    setCargando(true)
    setError(null)
    setItems([])
    setPagina(0)
    setTotalPaginas(0)
    setTotal(0)
    cargarRef
      .current(0)
      .then((datos) => {
        if (!vigente) return
        setItems(datos?.contenido ?? [])
        setTotalPaginas(datos?.totalPaginas ?? 0)
        setTotal(datos?.totalElementos ?? datos?.contenido?.length ?? 0)
      })
      .catch((e) => vigente && setError(e))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [clave, intento])

  const verMas = useCallback(async () => {
    const siguiente = pagina + 1
    setCargandoMas(true)
    try {
      const datos = await cargarRef.current(siguiente)
      setItems((previos) => [...previos, ...(datos?.contenido ?? [])])
      setPagina(siguiente)
      setTotalPaginas(datos?.totalPaginas ?? 0)
    } catch (e) {
      setError(e)
    } finally {
      setCargandoMas(false)
    }
  }, [pagina])

  const quitar = useCallback((predicado) => setItems((previos) => previos.filter((i) => !predicado(i))), [])
  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  return { items, total, cargando, cargandoMas, error, hayMas: pagina + 1 < totalPaginas, verMas, quitar, reintentar }
}
