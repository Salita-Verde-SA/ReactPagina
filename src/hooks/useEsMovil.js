import { useEffect, useState } from 'react'
import { esMovil } from '../utils/breakpoints'

/** true mientras el ancho de la ventana es de móvil (< 768 px); se actualiza al redimensionar. */
export function useEsMovil() {
  const [movil, setMovil] = useState(() => esMovil())
  useEffect(() => {
    const alRedimensionar = () => setMovil(esMovil())
    window.addEventListener('resize', alRedimensionar)
    return () => window.removeEventListener('resize', alRedimensionar)
  }, [])
  return movil
}
