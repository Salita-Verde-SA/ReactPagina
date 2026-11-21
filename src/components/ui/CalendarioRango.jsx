import { useEffect, useRef, useState } from 'react'
import { rangoHoy } from '../../utils/fechasFiltro'
import {
  anadirMeses,
  enRango,
  esDeshabilitado,
  etiquetaDia,
  etiquetaMes,
  matrizMes,
  moverFoco,
  seleccionarDia,
} from '../../utils/calendario'
import BotonCircular from './BotonCircular'

const DIAS = [
  ['Lun', 'lunes'], ['Mar', 'martes'], ['Mié', 'miércoles'], ['Jue', 'jueves'], ['Vie', 'viernes'], ['Sáb', 'sábado'], ['Dom', 'domingo'],
]

const mesDe = (iso) => {
  const [a, m] = iso.split('-').map(Number)
  return { anio: a, mes: m - 1 }
}

/**
 * Calendario de rango (tarjeta neumórfica): elegís el inicio y luego el fin; los extremos son discos verdes con
 * resplandor y los días intermedios van sobre una pista hundida. Patrón ARIA grid (`aria-selected`, etiquetas
 * "sábado 5 de diciembre"): flechas mueven por día y semana, Inicio/Fin por semana, RePág/AvPág por mes, Enter
 * elige y Escape llama a `onCerrar`. `min`/`max` (ISO) deshabilitan días. `onCambio({ desde, hasta })`.
 */
function CalendarioRango({ desde, hasta, min, max, hoy, onCambio, onCerrar, className = '' }) {
  const hoyIso = hoy ?? rangoHoy().desde
  const inicial = desde ?? min ?? hoyIso
  const [visible, setVisible] = useState(() => mesDe(inicial))
  const [foco, setFoco] = useState(() => (esDeshabilitado(inicial, { min, max }) ? (min ?? inicial) : inicial))
  const enfocarRef = useRef(false)
  const rejillaRef = useRef(null)

  const limites = { min, max }
  const semanas = matrizMes(visible.anio, visible.mes)
  const primeroDelMes = `${String(visible.anio).padStart(4, '0')}-${String(visible.mes + 1).padStart(2, '0')}-01`
  const anteriorBloqueado = min !== undefined && primeroDelMes <= `${min.slice(0, 7)}-01`
  const siguienteBloqueado = max !== undefined && anadirMeses(primeroDelMes, 1) > max

  // Un inicio nuevo desde afuera (accesos "Hoy" / "Este finde") o un día de otro mes lleva la vista a ese mes.
  useEffect(() => {
    if (!desde) return
    const destino = mesDe(desde)
    setVisible((previo) => (previo.anio === destino.anio && previo.mes === destino.mes ? previo : destino))
  }, [desde])

  // El foco del teclado llega al botón del día recién activo (solo tras navegar con teclado).
  useEffect(() => {
    if (!enfocarRef.current) return
    enfocarRef.current = false
    rejillaRef.current?.querySelector(`[data-iso="${foco}"]`)?.focus()
  }, [foco, visible])

  const irAlMes = (delta) => {
    const nuevo = anadirMeses(primeroDelMes, delta)
    setVisible(mesDe(nuevo))
    // El día con foco sigue dentro del mes visible.
    const enfocable = anadirMeses(foco, delta)
    setFoco(esDeshabilitado(enfocable, limites) ? (min ?? enfocable) : enfocable)
  }

  const elegir = (iso) => {
    setFoco(iso)
    onCambio?.(seleccionarDia({ desde, hasta }, iso))
  }

  const alTeclear = (e) => {
    if (e.key === 'Escape' && onCerrar) {
      e.preventDefault()
      e.stopPropagation()
      onCerrar()
      return
    }
    const destino = moverFoco(foco, e.key, limites)
    if (destino === null) return
    e.preventDefault()
    enfocarRef.current = true
    setFoco(destino)
    const { anio, mes } = mesDe(destino)
    if (anio !== visible.anio || mes !== visible.mes) setVisible({ anio, mes })
  }

  return (
    <div className={`ui-cal ${className}`.trim()}>
      <div className="ui-cal__cabecera">
        <BotonCircular
          etiqueta="Mes anterior"
          icono="chevron"
          tamanio="sm"
          className="ui-cal__nav ui-cal__nav--anterior"
          disabled={anteriorBloqueado}
          onClick={() => irAlMes(-1)}
        />
        <h3 className="ui-cal__titulo" aria-live="polite">{etiquetaMes(visible.anio, visible.mes)}</h3>
        <BotonCircular
          etiqueta="Mes siguiente"
          icono="chevron"
          tamanio="sm"
          className="ui-cal__nav"
          disabled={siguienteBloqueado}
          onClick={() => irAlMes(1)}
        />
      </div>
      <table className="ui-cal__rejilla" role="grid" aria-label={etiquetaMes(visible.anio, visible.mes)} ref={rejillaRef} onKeyDown={alTeclear}>
        <thead>
          <tr>
            {DIAS.map(([corto, largo]) => (
              <th key={corto} scope="col" abbr={largo} className="ui-cal__dia-semana">
                {corto}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana) => (
            <tr key={semana[0].iso}>
              {semana.map(({ iso, dia, fueraDelMes }) => {
                const posicion = enRango(iso, { desde, hasta })
                const deshabilitado = esDeshabilitado(iso, limites)
                const seleccionado = posicion !== null
                return (
                  <td
                    key={iso}
                    role="gridcell"
                    aria-selected={seleccionado}
                    className={`ui-cal__celda${posicion ? ` ui-cal__celda--${posicion}` : ''}`}
                  >
                    <button
                      type="button"
                      data-iso={iso}
                      className={`ui-cal__dia${fueraDelMes ? ' ui-cal__dia--fuera' : ''}${iso === hoyIso ? ' ui-cal__dia--hoy' : ''}${
                        posicion === 'inicio' || posicion === 'fin' || posicion === 'unico' ? ' ui-cal__dia--extremo' : ''
                      }`}
                      tabIndex={iso === foco ? 0 : -1}
                      disabled={deshabilitado}
                      aria-label={etiquetaDia(iso)}
                      aria-current={iso === hoyIso ? 'date' : undefined}
                      onClick={() => elegir(iso)}
                    >
                      <span className="ui-cal__num" aria-hidden="true">{dia}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default CalendarioRango
