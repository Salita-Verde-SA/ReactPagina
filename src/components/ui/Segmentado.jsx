import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { indiceSiguiente } from '../../utils/segmentado'

/**
 * Control segmentado (ARIA tabs, activación automática). `opciones`: `[{ valor, etiqueta, to? }]`.
 * Con `to` cada pestaña es un enlace (la pestaña es una ruta): las flechas mueven el foco y activan el enlace.
 * Si no caben, la fila se desplaza horizontalmente sin desbordar el documento.
 */
function Segmentado({ opciones, valor, onCambio, etiqueta, className = '' }) {
  const refs = useRef([])
  const actual = opciones.findIndex((o) => o.valor === valor)

  const alTeclear = (evento) => {
    const enFoco = refs.current.indexOf(document.activeElement)
    if (enFoco === -1) return
    const siguiente = indiceSiguiente(enFoco, opciones.length, evento.key)
    if (siguiente === enFoco && !['Home', 'End'].includes(evento.key)) return
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(evento.key)) return
    evento.preventDefault()
    const destino = refs.current[siguiente]
    destino?.focus()
    if (opciones[siguiente].to) destino?.click()
    else onCambio?.(opciones[siguiente].valor)
  }

  return (
    <div role="tablist" aria-label={etiqueta} className={`ui-segmentado ${className}`.trim()} onKeyDown={alTeclear}>
      {opciones.map((opcion, i) => {
        const seleccionada = i === actual
        const comunes = {
          ref: (el) => { refs.current[i] = el },
          role: 'tab',
          'aria-selected': seleccionada,
          tabIndex: seleccionada ? 0 : -1,
          className: 'ui-segmentado__opcion',
        }
        return opcion.to ? (
          <Link key={opcion.valor} {...comunes} to={opcion.to}>
            {opcion.etiqueta}
          </Link>
        ) : (
          <button key={opcion.valor} {...comunes} type="button" onClick={() => onCambio?.(opcion.valor)}>
            {opcion.etiqueta}
          </button>
        )
      })}
    </div>
  )
}

export default Segmentado
