import { useEffect, useState } from 'react'

const leer = () => (document.body.classList.contains('claro') ? 'light' : 'dark')

/** Tema de la app según la clase `claro` del body: `'dark' | 'light'` (no sigue al sistema operativo). */
export function useTemaActual() {
  const [tema, setTema] = useState(leer)
  useEffect(() => {
    setTema(leer())
    const observador = new MutationObserver(() => setTema(leer()))
    observador.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    return () => observador.disconnect()
  }, [])
  return tema
}
