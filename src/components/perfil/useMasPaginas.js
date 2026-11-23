import { useCallback, useState } from 'react'

/**
 * "Ver más" al final de un carrusel del perfil: agrega la página siguiente (de a `cargarMas(pagina)`) a los ítems
 * iniciales sin repetir los que ya estaban (`clave(item)`). Un error deja el botón disponible para reintentar.
 */
export function useMasPaginas(inicialHayMas, cargarMas, clave) {
  const [extra, setExtra] = useState([])
  const [pagina, setPagina] = useState(0)
  const [hayMas, setHayMas] = useState(Boolean(inicialHayMas))
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)

  const verMas = useCallback(async () => {
    if (!cargarMas) return
    const siguiente = pagina + 1
    setCargando(true)
    setError(null)
    try {
      const datos = await cargarMas(siguiente)
      setExtra((previos) => {
        const vistos = new Set(previos.map(clave))
        return [...previos, ...(datos?.contenido ?? []).filter((i) => !vistos.has(clave(i)))]
      })
      setPagina(siguiente)
      setHayMas(siguiente + 1 < (datos?.totalPaginas ?? 0))
    } catch (e) {
      setError(e)
    } finally {
      setCargando(false)
    }
  }, [pagina, cargarMas, clave])

  const combinar = useCallback(
    (iniciales) => {
      const vistos = new Set(iniciales.map(clave))
      return [...iniciales, ...extra.filter((i) => !vistos.has(clave(i)))]
    },
    [extra, clave]
  )

  return { hayMas, cargando, error, verMas, combinar }
}
