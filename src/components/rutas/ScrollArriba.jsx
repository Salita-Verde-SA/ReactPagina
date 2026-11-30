import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * Al entrar a otra pantalla (cambia la ruta, no solo los filtros de la URL) la página arranca arriba de todo.
 * Volver atrás/adelante (POP) no fuerza nada: se respeta dónde estabas.
 */
function ScrollArriba() {
  const { pathname } = useLocation()
  const tipo = useNavigationType()

  useEffect(() => {
    if (tipo !== 'POP') window.scrollTo(0, 0)
    // solo cuando cambia la pantalla
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return null
}

export default ScrollArriba
