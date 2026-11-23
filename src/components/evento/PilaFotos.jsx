import { useCallback, useEffect, useRef, useState } from 'react'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { fotosDelEvento, pasoPorRueda, siguienteIndice } from '../../utils/pilaFotos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/paginas/pilaFotos.css'

const UMBRAL_ARRASTRE = 40

const TECLAS = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
  End: Infinity,
  Home: -Infinity,
}

/** Día de la semana, día y mes cortos ("sáb", "28", "nov"); `null` si la fecha no es válida. */
function partesFecha(fechaIso) {
  if (!fechaIso) return null
  const fecha = new Date(fechaIso)
  if (Number.isNaN(fecha.getTime())) return null
  const corto = (opciones) => new Intl.DateTimeFormat('es-AR', opciones).format(fecha).replace('.', '')
  return { semana: corto({ weekday: 'short' }), dia: String(fecha.getDate()), mes: corto({ month: 'short' }) }
}

/**
 * Pila vertical de fotos del evento en 3D (CSS puro): la activa al centro y, como mucho, una vecina inclinada arriba
 * y otra abajo. A la izquierda va la fecha y a la derecha los controles. Se navega con botones, teclado, rueda
 * (una foto por gesto) y swipe vertical sobre la activa. Con una sola foto no hay controles ni gestos.
 */
function PilaFotos({ evento }) {
  const fotos = fotosDelEvento(evento)
  const total = fotos.length
  const varias = total > 1
  const reducido = usePrefiereMenosMovimiento()
  const [activa, setActiva] = useState(0)
  const activaRef = useRef(0)
  const contenedorRef = useRef(null)
  const ultimaRuedaRef = useRef(0)
  const inicioArrastreRef = useRef(null)
  const fecha = partesFecha(evento?.fechaEvento)
  const titulo = evento?.titulo ?? ''

  const mover = useCallback(
    (delta) => {
      const destino = siguienteIndice(activaRef.current, total, delta)
      activaRef.current = destino
      setActiva(destino)
    },
    [total]
  )

  // La rueda necesita un listener nativo no pasivo: solo así se puede frenar el scroll de la página mientras gira la pila
  useEffect(() => {
    const contenedor = contenedorRef.current
    if (!varias || !contenedor) return undefined
    const alGirar = (e) => {
      const direccion = e.deltaY > 0 ? 1 : -1
      if (siguienteIndice(activaRef.current, total, direccion) === activaRef.current) return // extremo: scroll normal
      e.preventDefault()
      const ahora = Date.now()
      if (pasoPorRueda(e.deltaY, ultimaRuedaRef.current, ahora) === 0) return
      ultimaRuedaRef.current = ahora
      mover(direccion)
    }
    contenedor.addEventListener('wheel', alGirar, { passive: false })
    return () => contenedor.removeEventListener('wheel', alGirar)
  }, [varias, total, mover])

  const alTeclear = (e) => {
    const delta = TECLAS[e.key]
    if (delta === undefined) return
    e.preventDefault()
    mover(delta)
  }

  const alSoltar = (e) => {
    const inicio = inicioArrastreRef.current
    inicioArrastreRef.current = null
    if (inicio === null) return
    const desplazamiento = e.clientY - inicio
    if (Math.abs(desplazamiento) >= UMBRAL_ARRASTRE) mover(desplazamiento < 0 ? 1 : -1)
  }

  const visibles = fotos.map((url, indice) => ({ url, indice, d: indice - activa })).filter((f) => Math.abs(f.d) <= 1)

  const propiedadesGrupo = varias
    ? {
        ref: contenedorRef,
        role: 'group',
        'aria-roledescription': 'carrusel',
        'aria-label': 'Fotos del evento',
        tabIndex: 0,
        onKeyDown: alTeclear,
      }
    : {}

  return (
    <div
      className={`ui-pila${reducido ? ' ui-pila--reducido' : ''}${varias ? '' : ' ui-pila--una'}`}
      {...propiedadesGrupo}
    >
      {fecha ? (
        <p className="ui-pila__fecha">
          <span>{fecha.semana}</span>
          <b>{fecha.dia}</b>
          <span>{fecha.mes}</span>
          {evento?.horaEvento && <span>{evento.horaEvento}</span>}
        </p>
      ) : (
        <span aria-hidden="true" />
      )}

      <div className="ui-pila__escena">
        {visibles.map(({ url, indice, d }) => {
          const esActiva = d === 0
          const gestos = esActiva && varias
            ? {
                onPointerDown: (e) => {
                  inicioArrastreRef.current = e.clientY
                },
                onPointerUp: alSoltar,
                onPointerCancel: () => {
                  inicioArrastreRef.current = null
                },
              }
            : {}
          return (
            <figure
              key={indice}
              className="ui-pila__foto"
              data-d={d}
              data-a={Math.abs(d)}
              style={{ '--d': d, '--a': Math.abs(d) }}
              aria-hidden={esActiva ? undefined : 'true'}
              {...gestos}
            >
              <img
                src={url}
                alt={esActiva ? (varias ? `${titulo}, foto ${indice + 1} de ${total}` : titulo) : ''}
                draggable={false}
              />
            </figure>
          )
        })}
      </div>

      <div className="ui-pila__lado">
        {varias && (
          <>
            <BotonCircular
              etiqueta="Foto anterior"
              icono="arriba"
              tamanio="sm"
              disabled={activa === 0}
              onClick={() => mover(-1)}
            />
            <span className="ui-pila__cuenta">
              <b>{activa + 1}</b>/{total}
            </span>
            <span className="ui-pila__riel" aria-hidden="true">
              {fotos.map((_, i) => (
                <i key={i} className={i === activa ? 'on' : undefined} />
              ))}
            </span>
            <BotonCircular
              etiqueta="Foto siguiente"
              icono="abajo"
              tamanio="sm"
              disabled={activa === total - 1}
              onClick={() => mover(1)}
            />
            <span className="solo-lectores" aria-live="polite">
              Foto {activa + 1} de {total}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

export default PilaFotos
