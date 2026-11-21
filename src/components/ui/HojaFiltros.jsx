import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useEsMovil } from '../../hooks/useEsMovil'
import { useConteoEventos } from '../../hooks/useConteoEventos'
import { lugaresData, subtiposPorLugar } from '../../utils/catalogos'
import { nombreRangoActivo, rangoFinde, rangoHoy } from '../../utils/fechasFiltro'
import Boton from './Boton'
import BotonCircular from './BotonCircular'
import Campo from './Campo'
import Chip from './Chip'
import IconTile from './IconTile'

export const TODAS_LAS_LOCALIDADES = 'TODAS'

const FOCALIZABLES = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Quita los valores vacíos del borrador (lo que se aplica y se cuenta). */
function limpiar(filtros) {
  return Object.fromEntries(Object.entries(filtros).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== ''))
}

function Contenido({ inicial, localidades, onAplicar, onCerrar }) {
  const [borrador, setBorrador] = useState(() => limpiar(inicial ?? {}))
  const hojaRef = useRef(null)
  const movil = useEsMovil()
  const centrada = movil ? '' : ' ui-hoja--centrada'
  const cerrarRef = useRef(onCerrar)
  cerrarRef.current = onCerrar

  // Foco: entra a la hoja, queda atrapado, Escape cierra y al cerrar vuelve al elemento que la abrió.
  useEffect(() => {
    const previo = document.activeElement
    const hoja = hojaRef.current
    hoja?.querySelector(FOCALIZABLES)?.focus()
    document.body.style.overflow = 'hidden'
    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrarRef.current()
        return
      }
      if (e.key !== 'Tab' || !hoja) return
      const elementos = [...hoja.querySelectorAll(FOCALIZABLES)]
      if (elementos.length === 0) return
      const primero = elementos[0]
      const ultimo = elementos[elementos.length - 1]
      if (e.shiftKey && (document.activeElement === primero || !hoja.contains(document.activeElement))) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && (document.activeElement === ultimo || !hoja.contains(document.activeElement))) {
        e.preventDefault()
        primero.focus()
      }
    }
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = ''
      if (previo && typeof previo.focus === 'function') previo.focus()
    }
  }, [])

  const cambiar = (cambios) => setBorrador((previo) => limpiar({ ...previo, ...cambios }))
  const tipoActual = lugaresData.find((l) => l.tipoLugar === borrador.tipoLugar)
  const generos = tipoActual ? subtiposPorLugar[tipoActual.id] ?? [] : []
  const rango = nombreRangoActivo(borrador)

  // Conteo en vivo: la localidad "mi localidad" / "todas" no restringe el conteo.
  const paraContar = limpiar({ ...borrador, localidad: borrador.localidad === TODAS_LAS_LOCALIDADES ? undefined : borrador.localidad })
  const { total, cargando } = useConteoEventos(paraContar, true)
  const etiquetaVer = total === null ? 'Ver eventos' : `Ver ${total} ${total === 1 ? 'evento' : 'eventos'}`

  const aplicar = () => {
    onAplicar(borrador)
    onCerrar()
  }

  return createPortal(
    <div className={`ui-hoja__fondo${movil ? "" : " ui-hoja__fondo--centrada"}`} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div ref={hojaRef} role="dialog" aria-modal="true" aria-label="Filtros" className={`ui-hoja ui-vidrio${centrada}`}>
        <div className="ui-hoja__cabecera">
          <h2>Filtros</h2>
          <BotonCircular etiqueta="Cerrar filtros" icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
        </div>

        <div className="ui-hoja__cuerpo">
          <section>
            <h3>Tipo de lugar</h3>
            <div className="ui-hoja__tiles" role="group" aria-label="Tipo de lugar">
              {lugaresData.map((item) => (
                <IconTile
                  key={item.id}
                  icono={item.tipoLugar}
                  etiqueta={item.label}
                  activo={borrador.tipoLugar === item.tipoLugar}
                  onClick={() => cambiar({ tipoLugar: borrador.tipoLugar === item.tipoLugar ? undefined : item.tipoLugar, genero: undefined })}
                />
              ))}
            </div>
          </section>

          {generos.length > 0 && (
            <section>
              <h3>Géneros</h3>
              <div className="ui-hoja__chips" role="group" aria-label="Géneros">
                {generos.map((g) => (
                  <Chip key={g.id} etiqueta={g.label} activo={borrador.genero === g.id} onClick={() => cambiar({ genero: borrador.genero === g.id ? undefined : g.id })} />
                ))}
              </div>
            </section>
          )}

          <section>
            <h3>Fecha</h3>
            <div className="ui-hoja__chips" role="group" aria-label="Fecha">
              <Chip etiqueta="Hoy" activo={rango === 'hoy'} onClick={() => cambiar(rango === 'hoy' ? { desde: undefined, hasta: undefined } : rangoHoy())} />
              <Chip etiqueta="Este finde" activo={rango === 'finde'} onClick={() => cambiar(rango === 'finde' ? { desde: undefined, hasta: undefined } : rangoFinde())} />
            </div>
            <div className="ui-hoja__fechas">
              <Campo etiqueta="Desde" type="date" value={borrador.desde ?? ''} onChange={(e) => cambiar({ desde: e.target.value })} />
              <Campo etiqueta="Hasta" type="date" value={borrador.hasta ?? ''} onChange={(e) => cambiar({ hasta: e.target.value })} />
            </div>
          </section>

          <section className="ui-hoja__campos">
            <Campo
              etiqueta="Precio máximo"
              type="number"
              min="0"
              step="100"
              inputMode="numeric"
              placeholder="Sin límite"
              value={borrador.precioMax ?? ''}
              onChange={(e) => cambiar({ precioMax: e.target.value })}
            />
            <Campo etiqueta="Localidad" as="select" value={borrador.localidad ?? ''} onChange={(e) => cambiar({ localidad: e.target.value })}>
              <option value="">Mi localidad</option>
              <option value={TODAS_LAS_LOCALIDADES}>Todas</option>
              {localidades.map((l) => (
                <option key={l.id} value={l.id}>{l.nombre}</option>
              ))}
            </Campo>
          </section>
        </div>

        <div className="ui-hoja__pie">
          <Boton onClick={() => setBorrador({})}>Limpiar</Boton>
          <Boton variante="primario" onClick={aplicar} aria-busy={cargando || undefined}>
            {etiquetaVer}
          </Boton>
        </div>
      </div>
    </div>,
    document.body
  )
}

/** Hoja inferior de vidrio (diálogo centrado desde 768 px) con todos los filtros; el borrador se aplica solo al confirmar. */
function HojaFiltros({ abierta, ...props }) {
  if (!abierta) return null
  return <Contenido {...props} />
}

export default HojaFiltros
