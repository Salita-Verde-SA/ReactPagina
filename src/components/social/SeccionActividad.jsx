import { useEffect } from 'react'
import { AsistenciaService } from '../../services/asistenciaService'
import { usePaginada } from '../../hooks/usePaginada'
import { textoDeError } from '../../utils/textos'
import EventoCard from '../EventoCard'
import EstadoConsulta from '../EstadoConsulta'
import Boton from '../ui/Boton'
import Icono from '../ui/Icono'
import SeccionCabecera from '../ui/SeccionCabecera'
import '../../css/ui/social.css'

const TAMANIO = 12

function Lista({ titulo, id, consulta, vacio, propia }) {
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = consulta
  return (
    <section className="perfil-seccion" aria-labelledby={id}>
      <SeccionCabecera id={id} titulo={titulo} />
      <EstadoConsulta
        cargando={cargando}
        error={error ? textoDeError(error, 'No pudimos cargar la actividad.') : null}
        vacio={!cargando && !error && items.length === 0}
        mensajeVacio={vacio}
        onReintentar={reintentar}
        textoCarga="Cargando…"
      />
      {items.length > 0 && (
        <ul className="ui-actividad">
          {items.map(({ publicacion, oculta }) => (
            <li key={publicacion.id} className="ui-actividad__item">
              <EventoCard evento={publicacion} />
              {propia && oculta && (
                <span role="img" aria-label="Oculta para los demás" className="ui-actividad__candado">
                  <Icono nombre="candado" tamanio={14} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {hayMas && (
        <Boton onClick={verMas} disabled={cargandoMas}>
          Ver más
        </Boton>
      )}
    </section>
  )
}

/**
 * Actividad de un perfil: "Próximas salidas" y "Fui". El servidor ya filtró por privacidad; en el perfil propio
 * las salidas ocultas llevan un candado. Un 403 (la persona no comparte su actividad) se muestra como tal.
 * `onTotales({ proximas, pasadas })` informa las cantidades (para el contador de check-ins).
 */
function SeccionActividad({ usuarioId, nombre, propia = false, onTotales }) {
  const primerNombre = (nombre ?? '').split(' ')[0] || 'Esta persona'
  const proximas = usePaginada((pagina) => AsistenciaService.actividad(usuarioId, { tipo: 'proximas', page: pagina, size: TAMANIO }), usuarioId)
  const pasadas = usePaginada((pagina) => AsistenciaService.actividad(usuarioId, { tipo: 'pasadas', page: pagina, size: TAMANIO }), usuarioId)

  useEffect(() => {
    if (!pasadas.cargando && !proximas.cargando) onTotales?.({ proximas: proximas.total, pasadas: pasadas.total })
    // onTotales cambia de identidad en cada render del padre; solo importan los totales
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proximas.cargando, pasadas.cargando, proximas.total, pasadas.total])

  if (proximas.error?.status === 403 || pasadas.error?.status === 403) {
    return <p className="perfil-vacio">{primerNombre} no comparte su actividad.</p>
  }

  return (
    <>
      <Lista
        titulo="Próximas salidas"
        id="perfil-proximas"
        consulta={proximas}
        propia={propia}
        vacio={propia ? 'Cuando marques que vas a un evento, aparece acá.' : `${primerNombre} todavía no marcó salidas próximas.`}
      />
      <Lista
        titulo="Fui"
        id="perfil-fui"
        consulta={pasadas}
        propia={propia}
        vacio={propia ? 'Los eventos a los que vayas quedan registrados acá.' : `${primerNombre} todavía no tiene eventos en su historial.`}
      />
    </>
  )
}

export default SeccionActividad
