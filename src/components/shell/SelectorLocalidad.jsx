import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useEsMovil } from '../../hooks/useEsMovil'
import { calcularPosicion, calcularPosicionLateral, filtrarOpciones, indicePorLetra, moverIndice } from '../../utils/desplegable'
import Icono from '../ui/Icono'

const UMBRAL_FILTRO = 8

/**
 * Selector de localidad: disparador en píldora + listbox accesible de vidrio.
 * El panel va en un portal (el backdrop-filter del header impediría desenfocar el contenido que queda debajo)
 * y se posiciona con `position: fixed` junto al disparador. Bajo 768 px se muestra como hoja inferior con velo.
 * `onChange` recibe el id de la localidad elegida. `abrirAlMontar` + `onCerrar` sirven al selector del banner.
 */
function SelectorLocalidad({ value, localidades, onChange, className = '', abrirAlMontar = false, onCerrar }) {
  const [abierto, setAbierto] = useState(abrirAlMontar)
  const [consulta, setConsulta] = useState('')
  const [activo, setActivo] = useState(0)
  const [posicion, setPosicion] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [posCaja, setPosCaja] = useState(null)
  const movil = useEsMovil()
  const idLista = useId()
  const disparadorRef = useRef(null)
  const panelRef = useRef(null)
  const listaRef = useRef(null)
  const campoRef = useRef(null)
  const lupaRef = useRef(null)
  const consultaRef = useRef('')
  consultaRef.current = consulta
  const sobreCabeceraRef = useRef(false)
  const cajaRef = useRef(null)
  const anchoMaxRef = useRef(0)
  const temporizadorRef = useRef(0)
  const enfocarCampoRef = useRef(false)

  const conFiltro = localidades.length > UMBRAL_FILTRO
  const visibles = useMemo(() => filtrarOpciones(localidades, consulta), [localidades, consulta])
  const actual = localidades.find((l) => l.id === value)
  const idOpcion = (i) => `${idLista}-op-${i}`
  const idActivo = visibles[activo] ? idOpcion(activo) : undefined

  const cerrar = useCallback(
    (devolverFoco = true) => {
      setAbierto(false)
      window.clearTimeout(temporizadorRef.current)
      anchoMaxRef.current = 0
      setBuscando(false)
      setPosCaja(null)
      setConsulta('')
      if (devolverFoco) disparadorRef.current?.focus()
      onCerrar?.()
    },
    [onCerrar],
  )

  const abrir = () => {
    const i = localidades.findIndex((l) => l.id === value)
    setConsulta('')
    setBuscando(false)
    setActivo(Math.max(0, i))
    setAbierto(true)
  }

  const elegir = (opcion) => {
    if (!opcion) return
    onChange(opcion.id)
    cerrar()
  }

  // Posición junto al disparador (escritorio); se recalcula al redimensionar o desplazar.
  const medir = useCallback(() => {
    const ancla = disparadorRef.current?.getBoundingClientRect()
    const panel = panelRef.current
    if (!ancla || !panel) return
    // El ancho nunca se encoge al filtrar: el panel conserva el de la lista completa.
    anchoMaxRef.current = Math.max(anchoMaxRef.current, panel.offsetWidth)
    setPosicion({
      ...calcularPosicion(
        ancla,
        { alto: panel.scrollHeight, ancho: anchoMaxRef.current },
        { ancho: window.innerWidth, alto: window.innerHeight },
      ),
      minWidth: anchoMaxRef.current,
    })
  }, [])

  useLayoutEffect(() => {
    if (!abierto || movil) return undefined
    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('scroll', medir, true)
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('scroll', medir, true)
    }
  }, [abierto, movil, medir, visibles.length])

  // Caja lateral de búsqueda (escritorio): junto al panel, a la derecha o a la izquierda si no entra.
  useLayoutEffect(() => {
    const panel = panelRef.current?.getBoundingClientRect()
    if (!buscando || movil || !panel || !cajaRef.current) return
    setPosCaja(
      calcularPosicionLateral(panel, { ancho: cajaRef.current.offsetWidth }, { ancho: window.innerWidth, alto: window.innerHeight }),
    )
  }, [buscando, movil, posicion, visibles.length])

  useEffect(() => () => window.clearTimeout(temporizadorRef.current), [])

  // Foco al abrir: la lista (el campo de búsqueda solo se enfoca al pedirlo con la lupa o al teclear).
  useEffect(() => {
    if (abierto) listaRef.current?.focus({ preventScroll: true })
  }, [abierto])

  // Tras expandir con clic o tecla, el campo recién montado recibe el foco.
  useEffect(() => {
    if (buscando && enfocarCampoRef.current) {
      enfocarCampoRef.current = false
      campoRef.current?.focus({ preventScroll: true })
    }
  }, [buscando])

  const expandir = () => {
    enfocarCampoRef.current = true
    if (campoRef.current) campoRef.current.focus({ preventScroll: true })
    setBuscando(true)
  }
  const colapsar = () => {
    setBuscando(false)
    setPosCaja(null)
    setConsulta('')
    setActivo(0)
  }
  const entrarHover = () => {
    window.clearTimeout(temporizadorRef.current)
    sobreCabeceraRef.current = true
    if (puedeHover()) setBuscando(true)
  }
  // Pequeño margen para cruzar el hueco entre el panel y la caja lateral sin que se cierre.
  const salirHover = () => {
    sobreCabeceraRef.current = false
    window.clearTimeout(temporizadorRef.current)
    temporizadorRef.current = window.setTimeout(() => {
      if (!sobreCabeceraRef.current && !consultaRef.current && document.activeElement !== campoRef.current) {
        setBuscando(false)
        setPosCaja(null)
      }
    }, 140)
  }
  const puedeHover = () => window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches === true

  // Clic fuera cierra (sin devolver el foco: el clic ya lo movió).
  useEffect(() => {
    if (!abierto) return undefined
    const alPulsar = (e) => {
      if (panelRef.current?.contains(e.target) || cajaRef.current?.contains(e.target) || disparadorRef.current?.contains(e.target)) return
      cerrar(false)
    }
    document.addEventListener('mousedown', alPulsar)
    return () => document.removeEventListener('mousedown', alPulsar)
  }, [abierto, cerrar])

  // La opción activa siempre visible dentro del scroll interno.
  useEffect(() => {
    if (!abierto || !idActivo) return
    document.getElementById(idActivo)?.scrollIntoView?.({ block: 'nearest' })
  }, [abierto, idActivo])

  const alTeclear = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActivo((i) => moverIndice(i, 1, visibles.length))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActivo((i) => moverIndice(i, -1, visibles.length))
        break
      case 'Home':
        if (conFiltro && e.target === campoRef.current) return
        e.preventDefault()
        setActivo(visibles.length ? 0 : -1)
        break
      case 'End':
        if (conFiltro && e.target === campoRef.current) return
        e.preventDefault()
        setActivo(visibles.length - 1)
        break
      case 'Enter':
        if (e.target === lupaRef.current) return
        e.preventDefault()
        elegir(visibles[activo])
        break
      case ' ':
        if (e.target === lupaRef.current) return
        if (conFiltro && e.target === campoRef.current) return
        e.preventDefault()
        elegir(visibles[activo])
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        if (e.target === campoRef.current) {
          if (consulta) {
            setConsulta('')
            setActivo(0)
          } else {
            colapsar()
            listaRef.current?.focus({ preventScroll: true })
          }
        } else {
          cerrar()
        }
        break
      case 'Tab':
        cerrar()
        break
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (!conFiltro) {
            const i = indicePorLetra(visibles, e.key, activo)
            if (i >= 0) setActivo(i)
          } else if (e.target !== campoRef.current && e.target !== lupaRef.current) {
            // Con la lista enfocada, teclear expande el buscador y envía el carácter al campo.
            e.preventDefault()
            setConsulta((c) => c + e.key)
            setActivo(0)
            expandir()
          }
        }
    }
  }

  const alTeclearDisparador = (e) => {
    if (!abierto && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      abrir()
    }
  }

  const campo = (
    <input
      ref={campoRef}
      type="search"
      role="combobox"
      className="ui-desplegable__buscar"
      placeholder="Buscar localidad…"
      aria-label="Buscar localidad"
      aria-expanded="true"
      aria-controls={idLista}
      aria-activedescendant={idActivo}
      autoComplete="off"
      value={consulta}
      onChange={(e) => {
        setConsulta(e.target.value)
        setActivo(0)
      }}
      onBlur={() => {
        if (!consulta && !sobreCabeceraRef.current) {
          setBuscando(false)
          setPosCaja(null)
        }
      }}
    />
  )
  const estilo = movil || !posicion ? undefined : posicion
  const panel = (
    <>
      {movil && <div className="ui-desplegable__velo" onMouseDown={() => cerrar(false)} />}
      <div
        ref={panelRef}
        className={`ui-desplegable ui-vidrio-menu${movil ? ' ui-desplegable--hoja' : ''}${posicion?.arriba && !movil ? ' ui-desplegable--arriba' : ''}`}
        style={estilo}
        onKeyDown={alTeclear}
      >
        {movil && <span className="ui-desplegable__asa" aria-hidden="true" />}
        {conFiltro && (
          <div
            className={`ui-desplegable__cabecera${buscando ? ' is-buscando' : ''}`}
            onMouseEnter={entrarHover}
            onMouseLeave={salirHover}
          >
            <span className="ui-desplegable__rotulo">Localidad</span>
            <div className="ui-desplegable__busqueda">
              <button
                ref={lupaRef}
                type="button"
                className="ui-desplegable__lupa"
                aria-label="Buscar localidad"
                aria-expanded={buscando}
                tabIndex={buscando ? -1 : 0}
                onMouseDown={(e) => e.preventDefault()}
                onClick={expandir}
              >
                <Icono nombre="buscar" />
              </button>
              {buscando && movil && campo}
            </div>
          </div>
        )}
        <ul
          ref={listaRef}
          id={idLista}
          role="listbox"
          aria-label="Localidades"
          tabIndex={-1}
          aria-activedescendant={idActivo}
          className="ui-desplegable__lista"
        >
          {visibles.map((l, i) => {
            const seleccionada = l.id === value
            return (
              <li
                key={l.id}
                id={idOpcion(i)}
                role="option"
                aria-selected={seleccionada}
                className={`ui-desplegable__opcion${i === activo ? ' is-activa' : ''}${seleccionada ? ' is-seleccionada' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseMove={() => i !== activo && setActivo(i)}
                onClick={() => elegir(l)}
              >
                <span>{l.nombre}</span>
                {seleccionada && <Icono nombre="check" />}
              </li>
            )
          })}
        </ul>
        {visibles.length === 0 && <p className="ui-desplegable__vacio">Sin resultados</p>}
      </div>
      {buscando && !movil && (
        <div
          ref={cajaRef}
          className={`ui-desplegable__caja ui-vidrio-menu${posCaja?.lado === 'izquierda' ? ' ui-desplegable__caja--izquierda' : ''}`}
          style={posCaja ? { left: posCaja.left, top: posCaja.top } : { left: 0, top: 0, visibility: 'hidden' }}
          onKeyDown={alTeclear}
          onMouseEnter={entrarHover}
          onMouseLeave={salirHover}
        >
          <div className="ui-desplegable__busqueda ui-desplegable__busqueda--caja">
            <Icono nombre="buscar" />
            {campo}
          </div>
        </div>
      )}
    </>
  )

  return (
    <div className={`ui-localidad-envoltorio ${className}`.trim()}>
      <button
        ref={disparadorRef}
        type="button"
        className="ui-localidad"
        aria-label={`Localidad: ${actual?.nombre ?? ''}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={alTeclearDisparador}
      >
        <span className="ui-localidad__pin" aria-hidden="true"><Icono nombre="pin" /></span>
        <span className="ui-localidad__nombre">{actual?.nombre ?? ''}</span>
        <Icono nombre="chevron" className="ui-localidad__flecha" />
      </button>
      {abierto && createPortal(panel, document.body)}
    </div>
  )
}

export default SelectorLocalidad
