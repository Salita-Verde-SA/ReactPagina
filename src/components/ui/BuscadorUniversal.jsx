import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useBusquedaUniversal } from '../../hooks/useBusquedaUniversal'
import { moverIndice } from '../../utils/desplegable'
import { armarOpciones, etiquetaResultado, rutaVerTodos } from '../../utils/opcionesBusqueda'
import Buscador from './Buscador'
import ContenidoResultado from './ContenidoResultado'
import Icono from './Icono'

const ANCHO_MINIMO_PANEL = 380
const MARGEN = 12

/**
 * Buscador del header como combobox ARIA (listbox con grupos): con 2 o más caracteres consulta la búsqueda
 * unificada (debounce y abort en `useBusquedaUniversal`) y muestra Personas, Lugares y Eventos en un menú de
 * vidrio. Flechas recorren todas las filas (y "Ver todos"), Enter abre la activa (sin activa envía el texto),
 * Escape cierra y el clic fuera también. `onSeleccion` avisa al contenedor (p. ej. cerrar el buscador móvil); `reemplazar()` (opcional) indica si navegar con `replace`.
 * Con `anclaPanelRef` (el header en móvil) el panel ocupa todo el ancho de la ventana justo debajo de ese elemento.
 */
function BuscadorUniversal({ valor, onCambio, onEnviar, onSeleccion, reemplazar, inputRef, etiqueta, anclaPanelRef, ...resto }) {
  const navigate = useNavigate()
  const id = useId()
  const idLista = `${id}-lista`
  const formRef = useRef(null)
  const panelRef = useRef(null)
  const [cerrado, setCerrado] = useState(false)
  const [enfocado, setEnfocado] = useState(false)
  const [activo, setActivo] = useState(-1)
  const [posicion, setPosicion] = useState(null)

  const { resultados, cargando, error, consulta } = useBusquedaUniversal(valor)
  const { grupos, planas } = useMemo(() => armarOpciones(resultados), [resultados])
  const hayConsulta = consulta.length >= 2
  const abierto = hayConsulta && enfocado && !cerrado
  const sinResultados = !!resultados && planas.length === 0
  // Con resultados la última opción es "Ver todos"; el total de opciones navegables incluye esa fila.
  const total = planas.length > 0 ? planas.length + 1 : 0
  const idOpcion = (i) => `${id}-op-${i}`
  const idActivo = abierto && activo >= 0 && activo < total ? idOpcion(activo) : undefined

  // Cada cambio de texto o de resultados reinicia la fila activa y reabre el menú.
  useEffect(() => {
    setActivo(-1)
  }, [resultados, consulta])
  useEffect(() => {
    setCerrado(false)
  }, [consulta])

  const medir = useCallback(() => {
    const ancla = anclaPanelRef?.current?.getBoundingClientRect()
    if (ancla) {
      setPosicion({ top: ancla.bottom, left: 0, width: window.innerWidth })
      return
    }
    const caja = formRef.current?.getBoundingClientRect()
    if (!caja) return
    const ancho = Math.min(Math.max(caja.width, ANCHO_MINIMO_PANEL), window.innerWidth - MARGEN * 2)
    const left = Math.max(MARGEN, Math.min(caja.left, window.innerWidth - ancho - MARGEN))
    setPosicion({ top: caja.bottom + 8, left, width: ancho })
  }, [anclaPanelRef])

  useLayoutEffect(() => {
    if (!abierto) return undefined
    medir()
    window.addEventListener('resize', medir)
    window.addEventListener('scroll', medir, true)
    return () => {
      window.removeEventListener('resize', medir)
      window.removeEventListener('scroll', medir, true)
    }
  }, [abierto, medir])

  // Clic fuera cierra (el texto se conserva).
  useEffect(() => {
    if (!abierto) return undefined
    const alPulsar = (e) => {
      if (formRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return
      setCerrado(true)
    }
    document.addEventListener('mousedown', alPulsar)
    return () => document.removeEventListener('mousedown', alPulsar)
  }, [abierto])

  // La fila activa siempre visible dentro del scroll del menú.
  useEffect(() => {
    if (idActivo) document.getElementById(idActivo)?.scrollIntoView?.({ block: 'nearest' })
  }, [idActivo])

  const ir = (destino) => {
    setCerrado(true)
    navigate(destino, { replace: Boolean(reemplazar?.()) })
    onSeleccion?.()
  }

  const elegir = (indice) => {
    if (indice === planas.length) ir(rutaVerTodos(consulta))
    else if (planas[indice]) ir(planas[indice].destino)
  }

  const alTeclear = (e) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!hayConsulta || total === 0) return
        e.preventDefault()
        if (!abierto) {
          setCerrado(false)
          return
        }
        setActivo((i) => moverIndice(i, e.key === 'ArrowDown' ? 1 : -1, total))
        break
      case 'Enter':
        if (abierto && activo >= 0 && activo < total) {
          e.preventDefault()
          elegir(activo)
        }
        break
      case 'Escape':
        if (abierto) {
          e.preventDefault()
          e.stopPropagation()
          setCerrado(true)
        }
        break
      default:
    }
  }

  const textoEstado = cargando ? 'Buscando…' : sinResultados ? `No encontramos nada con “${consulta}”.` : ''

  const panel = abierto && posicion && (
    <div
      ref={panelRef}
      className={`ui-universal ui-vidrio-menu${anclaPanelRef ? ' ui-universal--completo' : ''}`}
      style={posicion}
      onMouseDown={(e) => e.preventDefault()}
    >
      {error && <p className="ui-universal__estado" role="alert">{error}</p>}
      {!error && cargando && !resultados && <p className="ui-universal__estado">Buscando…</p>}
      {!error && sinResultados && <p className="ui-universal__estado">No encontramos nada con “{consulta}”.</p>}
      {planas.length > 0 && (
        <div id={idLista} role="listbox" aria-label="Resultados de búsqueda" className="ui-universal__lista">
          {grupos.map((grupo) => (
            <div key={grupo.tipo} role="group" aria-labelledby={`${id}-g-${grupo.tipo}`} className="ui-universal__grupo">
              <div id={`${id}-g-${grupo.tipo}`} className="ui-universal__titulo">{grupo.titulo}</div>
              {grupo.items.map(({ tipo, item, indice }) => (
                <div
                  key={`${tipo}-${item.id}`}
                  id={idOpcion(indice)}
                  role="option"
                  aria-selected={indice === activo}
                  aria-label={etiquetaResultado(tipo, item)}
                  className={`ui-universal__opcion${indice === activo ? ' is-activa' : ''}`}
                  onMouseMove={() => indice !== activo && setActivo(indice)}
                  onClick={() => elegir(indice)}
                >
                  <ContenidoResultado tipo={tipo} item={item} />
                </div>
              ))}
            </div>
          ))}
          <div
            id={idOpcion(planas.length)}
            role="option"
            aria-selected={activo === planas.length}
            className={`ui-universal__opcion ui-universal__opcion--todos${activo === planas.length ? ' is-activa' : ''}`}
            onMouseMove={() => activo !== planas.length && setActivo(planas.length)}
            onClick={() => elegir(planas.length)}
          >
            <Icono nombre="buscar" />
            <span>Ver todos los resultados de “{consulta}”</span>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <>
      <Buscador
        {...resto}
        valor={valor}
        onCambio={onCambio}
        onEnviar={onEnviar}
        etiqueta={etiqueta}
        inputRef={inputRef}
        formRef={formRef}
        inputProps={{
          role: 'combobox',
          'aria-expanded': abierto,
          'aria-controls': abierto && planas.length > 0 ? idLista : undefined,
          'aria-activedescendant': idActivo,
          'aria-autocomplete': 'list',
          onKeyDown: alTeclear,
          onFocus: () => setEnfocado(true),
          onBlur: () => setEnfocado(false),
        }}
      />
      <span className="solo-lectores" aria-live="polite">{textoEstado}</span>
      {panel && createPortal(panel, document.body)}
    </>
  )
}

export default BuscadorUniversal
