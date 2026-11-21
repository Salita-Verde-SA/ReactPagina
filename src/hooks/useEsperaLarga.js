import { useEffect, useState } from 'react'

/**
 * `true` solo si `cargando` sigue en `true` pasados `umbralMs` (2 s por defecto) y vuelve a `false`
 * en cuanto termina. Las respuestas rápidas no muestran nada (regla de Libraries.dev: < 2 s, sin efecto).
 */
export function useEsperaLarga(cargando, umbralMs = 2000) {
  const [larga, setLarga] = useState(false)
  useEffect(() => {
    if (!cargando) {
      setLarga(false)
      return undefined
    }
    const id = setTimeout(() => setLarga(true), umbralMs)
    return () => clearTimeout(id)
  }, [cargando, umbralMs])
  return larga && cargando
}
