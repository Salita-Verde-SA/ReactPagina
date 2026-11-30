import { useRef } from 'react'
import { lutCurva } from '../../utils/ajustesFoto'
import { fototecaTextos } from '../../utils/textos'

const T = fototecaTextos.editor
const LADO = 200
const PUNTOS = [
  { clave: 'sombras', x: 0.25 },
  { clave: 'medios', x: 0.5 },
  { clave: 'luces', x: 0.75 },
]
const MAXIMO = 50
const acotar = (v) => Math.min(MAXIMO, Math.max(-MAXIMO, Math.round(v)))

/**
 * Curva tonal simple con tres puntos (sombras, medios, luces) que se arrastran en vertical o se mueven con las flechas
 * (Mayús = de a 5, Inicio/Fin = extremos, Suprimir o doble clic = 0). Cada punto es un `slider` accesible de -50 a +50.
 * `valores`: `{ sombras, medios, luces }`; `onCambio(clave, valor)`.
 */
function CurvasTono({ valores, onCambio }) {
  const svg = useRef(null)
  const arrastre = useRef(null)
  const lut = lutCurva(valores)
  const trazo = Array.from({ length: 52 }, (_, i) => {
    const entrada = Math.min(255, i * 5)
    return `${(entrada / 255) * LADO},${LADO - (lut[entrada] / 255) * LADO}`
  }).join(' ')

  const alPresionar = (e, clave) => {
    arrastre.current = { id: e.pointerId, clave }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alArrastrar = (e, punto) => {
    const a = arrastre.current
    const caja = svg.current?.getBoundingClientRect()
    if (!a || a.id !== e.pointerId || a.clave !== punto.clave || !caja?.height) return
    const fraccion = (caja.bottom - e.clientY) / caja.height
    onCambio(punto.clave, acotar((fraccion - punto.x) * 100))
  }
  const alSoltar = (e) => {
    if (arrastre.current?.id === e.pointerId) arrastre.current = null
  }
  const alTeclear = (e, clave) => {
    const valor = valores[clave]
    const paso = e.shiftKey ? 5 : 1
    let nuevo = null
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') nuevo = valor + paso
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') nuevo = valor - paso
    else if (e.key === 'Home') nuevo = -MAXIMO
    else if (e.key === 'End') nuevo = MAXIMO
    else if (e.key === 'Delete' || e.key === 'Backspace') nuevo = 0
    if (nuevo === null) return
    e.preventDefault()
    onCambio(clave, acotar(nuevo))
  }

  return (
    <svg ref={svg} viewBox={`0 0 ${LADO} ${LADO}`} className="editor-foto__curvas" role="group" aria-label={T.curvas}>
      <rect x="0" y="0" width={LADO} height={LADO} className="editor-foto__curvas-fondo" />
      {[0.25, 0.5, 0.75].map((f) => (
        <g key={f} className="editor-foto__curvas-guia" aria-hidden="true">
          <line x1={f * LADO} y1="0" x2={f * LADO} y2={LADO} />
          <line x1="0" y1={f * LADO} x2={LADO} y2={f * LADO} />
        </g>
      ))}
      <line x1="0" y1={LADO} x2={LADO} y2="0" className="editor-foto__curvas-diagonal" aria-hidden="true" />
      <polyline points={trazo} className="editor-foto__curvas-trazo" aria-hidden="true" />
      {PUNTOS.map((punto) => {
        const valor = valores[punto.clave]
        return (
          <g key={punto.clave}>
            <circle
              cx={punto.x * LADO}
              cy={LADO - (punto.x + valor / 100) * LADO}
              r="9"
              className="editor-foto__curvas-punto"
              role="slider"
              tabIndex={0}
              aria-label={T.puntoCurva[punto.clave]}
              aria-orientation="vertical"
              aria-valuemin={-MAXIMO}
              aria-valuemax={MAXIMO}
              aria-valuenow={valor}
              onPointerDown={(e) => alPresionar(e, punto.clave)}
              onPointerMove={(e) => alArrastrar(e, punto)}
              onPointerUp={alSoltar}
              onPointerCancel={alSoltar}
              onKeyDown={(e) => alTeclear(e, punto.clave)}
              onDoubleClick={() => onCambio(punto.clave, 0)}
            />
          </g>
        )
      })}
    </svg>
  )
}

export default CurvasTono
