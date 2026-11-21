import { useEffect, useState } from 'react'

/** true si el ancho de la ventana es >= `px`; se actualiza al redimensionar. */
export function useAnchoMinimo(px) {
  const [cumple, setCumple] = useState(() => window.innerWidth >= px)
  useEffect(() => {
    const alRedimensionar = () => setCumple(window.innerWidth >= px)
    window.addEventListener('resize', alRedimensionar)
    return () => window.removeEventListener('resize', alRedimensionar)
  }, [px])
  return cumple
}
