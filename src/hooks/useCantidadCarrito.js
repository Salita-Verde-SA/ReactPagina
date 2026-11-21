import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { leer } from '../services/carritoLocal'
import { contarEntradas } from '../components/shell/etiquetasHeader'

/** Total de entradas en el carrito local; se relee al cambiar de ruta y cuando otra pestaña lo modifica. */
export function useCantidadCarrito() {
  const { pathname } = useLocation()
  const [cantidad, setCantidad] = useState(0)
  useEffect(() => {
    const contar = () => setCantidad(contarEntradas(leer()))
    contar()
    window.addEventListener('storage', contar)
    return () => window.removeEventListener('storage', contar)
  }, [pathname])
  return cantidad
}
