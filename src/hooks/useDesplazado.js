import { useEffect, useState } from 'react'

const leer = (umbral) => (typeof window === 'undefined' ? false : window.scrollY > umbral)

/** `true` cuando la página se desplazó más de `umbral` px; listener pasivo agrupado con requestAnimationFrame. */
export function useDesplazado(umbral = 4) {
  const [desplazado, setDesplazado] = useState(() => leer(umbral))

  useEffect(() => {
    let cuadro = 0
    const actualizar = () => {
      cuadro = 0
      setDesplazado(leer(umbral))
    }
    const alScroll = () => {
      if (!cuadro) cuadro = window.requestAnimationFrame(actualizar)
    }
    setDesplazado(leer(umbral))
    window.addEventListener('scroll', alScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', alScroll)
      if (cuadro) window.cancelAnimationFrame(cuadro)
    }
  }, [umbral])

  return desplazado
}
