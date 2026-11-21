import { useId, useRef } from 'react'
import { PASOS_PRECIO, indiceDeFraccion, indiceDePrecio, precioDeIndice } from '../../utils/pasosPrecio'

/**
 * Control escalonado de precio máximo (estilo "Distance" del kit neumórfico): pista hundida con un tope por paso,
 * pulgar en relieve con centro verde luminoso y etiquetas debajo (la actual en negrita). Es un único
 * `role="slider"` (flechas, Inicio/Fin, RePág/AvPág y arrastre táctil o con puntero). `valor` y `onCambio` usan el
 * `precioMax` de la URL (string; `undefined` = sin límite).
 */
function DeslizadorPrecio({ valor, onCambio, etiqueta = 'Precio máximo', className = '' }) {
  const idEtiqueta = useId()
  const pistaRef = useRef(null)
  const arrastrando = useRef(false)
  const indice = indiceDePrecio(valor)
  const ultimo = PASOS_PRECIO.length - 1

  const fijar = (nuevo) => {
    const i = Math.min(ultimo, Math.max(0, nuevo))
    if (i !== indice) onCambio?.(precioDeIndice(i))
  }

  const desdePuntero = (e) => {
    const caja = pistaRef.current?.getBoundingClientRect()
    if (!caja || caja.width === 0) return
    fijar(indiceDeFraccion((e.clientX - caja.left) / caja.width))
  }

  const alTeclear = (e) => {
    const mover = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -1, PageUp: 1 }[e.key]
    if (mover !== undefined) fijar(indice + mover)
    else if (e.key === 'Home') fijar(0)
    else if (e.key === 'End') fijar(ultimo)
    else return
    e.preventDefault()
  }

  return (
    <div className={`ui-deslizador ${className}`.trim()}>
      <div className="ui-deslizador__cabecera">
        <span className="ui-campo-etiqueta" id={idEtiqueta}>{etiqueta}</span>
        <span className="ui-deslizador__actual" aria-hidden="true">{PASOS_PRECIO[indice].texto}</span>
      </div>
      <div
        className="ui-deslizador__area"
        onPointerDown={(e) => {
          arrastrando.current = true
          e.currentTarget.setPointerCapture?.(e.pointerId)
          desdePuntero(e)
        }}
        onPointerMove={(e) => arrastrando.current && desdePuntero(e)}
        onPointerUp={() => { arrastrando.current = false }}
        onPointerCancel={() => { arrastrando.current = false }}
      >
        <div className="ui-deslizador__pista" ref={pistaRef}>
          <span className="ui-deslizador__relleno" style={{ width: `${(indice / ultimo) * 100}%` }} aria-hidden="true" />
          {PASOS_PRECIO.map((paso, i) => (
            <span
              key={paso.etiqueta}
              className={`ui-deslizador__tope${i <= indice ? ' ui-deslizador__tope--activo' : ''}`}
              style={{ left: `${(i / ultimo) * 100}%` }}
              aria-hidden="true"
            />
          ))}
          <div
            role="slider"
            tabIndex={0}
            className="ui-deslizador__pulgar"
            style={{ left: `${(indice / ultimo) * 100}%` }}
            aria-labelledby={idEtiqueta}
            aria-valuemin={0}
            aria-valuemax={ultimo}
            aria-valuenow={indice}
            aria-valuetext={PASOS_PRECIO[indice].texto}
            onKeyDown={alTeclear}
          >
            <span className="ui-deslizador__centro" aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="ui-deslizador__etiquetas" aria-hidden="true">
        {PASOS_PRECIO.map((paso, i) => (
          <span key={paso.etiqueta} className={i === indice ? 'is-actual' : undefined}>{paso.etiqueta}</span>
        ))}
      </div>
    </div>
  )
}

export default DeslizadorPrecio
