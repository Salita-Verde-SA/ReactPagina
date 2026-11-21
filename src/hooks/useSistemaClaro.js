import { useEffect, useState } from 'react'

const CONSULTA = '(prefers-color-scheme: light)'

/** `true` si el sistema operativo prefiere el esquema claro (independiente del tema de la app). */
export function useSistemaClaro() {
  const [claro, setClaro] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(CONSULTA).matches)
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia(CONSULTA)
    setClaro(mq.matches)
    const alCambiar = (e) => setClaro(e.matches)
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])
  return claro
}
