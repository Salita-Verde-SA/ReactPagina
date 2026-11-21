import { createElement } from 'react'
import { ICONOS, ICONO_RESPALDO } from './iconos'

/** Crea la forma y, si es un grupo, sus hijos (recursivo). */
function dibujar([etiqueta, atributos, hijos], i) {
  return createElement(etiqueta, { key: i, ...atributos }, hijos ? hijos.map(dibujar) : undefined)
}

/** Ícono SVG decorativo (aria-hidden) que hereda el color del texto. Un nombre desconocido usa "pin". */
function Icono({ nombre, tamanio, className = '' }) {
  const formas = ICONOS[nombre]
  if (!formas && import.meta.env.DEV) console.warn(`Icono: "${nombre}" no existe en el set; se dibuja "${ICONO_RESPALDO}"`)
  const dibujo = formas ?? ICONOS[ICONO_RESPALDO]
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`ui-icono ${className}`.trim()}
      style={tamanio ? { width: tamanio, height: tamanio } : undefined}
    >
      {dibujo.map(dibujar)}
    </svg>
  )
}

export default Icono
