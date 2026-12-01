import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useSenalVista } from '../hooks/useSenal'
import { buscarEventos, obtenerEvento } from '../services/eventosService'
import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { agregar } from '../services/carritoLocal'
import { useAnchoMinimo } from '../hooks/useAnchoMinimo'
import { useTemaActual } from '../hooks/useTemaActual'
import EstadoConsulta from '../components/EstadoConsulta'
import EventoCard from '../components/EventoCard'
import AmigosVan from '../components/social/AmigosVan'
import BotonMeGusta from '../components/social/BotonMeGusta'
import BarraAccionEvento from '../components/evento/BarraAccionEvento'
import DatosClave from '../components/evento/DatosClave'
import HojaCompartir from '../components/evento/HojaCompartir'
import PilaFotos from '../components/evento/PilaFotos'
import SelectorEntradas from '../components/evento/SelectorEntradas'
import TarjetaCompra from '../components/evento/TarjetaCompra'
import TextoExpandible from '../components/evento/TextoExpandible'
import Boton from '../components/ui/Boton'
import Carrusel from '../components/ui/Carrusel'
import Icono from '../components/ui/Icono'
import TickVerificado from '../components/ui/TickVerificado'
import { lugaresData } from '../utils/catalogos'
import { chipsGeneros, generoPrincipal } from '../utils/generosEvento'
import { cantidadSeleccion, estadoCta, formatearPrecio, itemsSeleccion, opcionesDeEntrada, precioDesde, totalSeleccion } from '../utils/entradas'
import { fechaDatoClave } from '../utils/fechasUi'

import '../css/ui/pagina.css'
import '../css/paginas/evento.css'

const RELACIONADOS = 8
/** Cuánto dura el estado "recién agregado" del CTA. */
const DURACION_AGREGADO_MS = 3000

/** Enlace del mapa: el que arma el servidor para la ubicación del evento, o las coordenadas del lugar; `null` si no hay. */
function urlMapa(evento, lugar) {
  if (evento.ubicacion?.enlaceMapa?.trim()) return evento.ubicacion.enlaceMapa.trim()
  if (Number.isFinite(lugar?.latitud) && Number.isFinite(lugar?.longitud)) {
    return `https://www.google.com/maps?q=${lugar.latitud},${lugar.longitud}`
  }
  return null
}

/**
 * "Más en {lugar}" (próximos eventos del mismo lugar) y "Parecidos" (mismo tipo de lugar y género; solo tipo si no
 * hay género). Sin el evento actual, sin repetir entre sí y ocultos si quedan vacíos. Si fallan no muestran nada.
 */
function EventosRelacionados({ evento, nombreLugar }) {
  const [mismoLugar, setMismoLugar] = useState([])
  const [parecidos, setParecidos] = useState([])

  useEffect(() => {
    const controlador = new AbortController()
    const opciones = { signal: controlador.signal }
    const pedidoLugar = evento.lugarId
      ? Promise.resolve().then(() => proximosEventosDeLugar(evento.lugarId, 0, opciones)).catch(() => null)
      : Promise.resolve(null)
    const filtros = { orden: 'fecha', size: RELACIONADOS + 4 }
    if (evento.tipoLugar) filtros.tipoLugar = evento.tipoLugar
    const principal = generoPrincipal(evento)
    if (principal) filtros.genero = principal
    const pedidoParecidos = evento.tipoLugar || principal
      ? Promise.resolve().then(() => buscarEventos(filtros, opciones)).catch(() => null)
      : Promise.resolve(null)

    Promise.all([pedidoLugar, pedidoParecidos]).then(([deLugar, deParecidos]) => {
      if (controlador.signal.aborted) return
      const lugar = (deLugar?.contenido ?? []).filter((e) => e.id !== evento.id).slice(0, RELACIONADOS)
      const vistos = new Set([evento.id, ...lugar.map((e) => e.id)])
      setMismoLugar(lugar)
      setParecidos((deParecidos?.contenido ?? []).filter((e) => !vistos.has(e.id)).slice(0, RELACIONADOS))
    })
    return () => controlador.abort()
  }, [evento])

  return (
    <>
      {mismoLugar.length > 0 && nombreLugar && (
        <Carrusel titulo={`Más en ${nombreLugar}`} to={`/lugar/${evento.lugarId}`}>
          {mismoLugar.map((otro) => (
            <EventoCard key={otro.id} evento={otro} variante="horizontal" />
          ))}
        </Carrusel>
      )}
      {parecidos.length > 0 && (
        <Carrusel titulo="Parecidos">
          {parecidos.map((otro) => (
            <EventoCard key={otro.id} evento={otro} variante="horizontal" />
          ))}
        </Carrusel>
      )}
    </>
  )
}

function DetalleEvento() {
  const { id } = useParams()
  const { autenticado } = useAuth()
  const navigate = useNavigate()
  const tema = useTemaActual()
  const esEscritorio = useAnchoMinimo(1024)

  const [estado, setEstado] = useState({ evento: null, cargando: true, error: null, noEncontrado: false })
  const [lugar, setLugar] = useState(null)
  useSenalVista(estado.evento?.id, { activo: autenticado })
  const [intento, setIntento] = useState(0)
  const [cantidades, setCantidades] = useState({})
  const [agregado, setAgregado] = useState(null)
  const [compartirAbierto, setCompartirAbierto] = useState(false)
  const temporizadorAgregado = useRef(null)

  useEffect(() => () => clearTimeout(temporizadorAgregado.current), [])

  useEffect(() => {
    const controlador = new AbortController()
    setEstado({ evento: null, cargando: true, error: null, noEncontrado: false })
    setLugar(null)
    obtenerEvento(id, { signal: controlador.signal })
      .then((evento) => {
        if (controlador.signal.aborted) return
        setEstado({ evento, cargando: false, error: null, noEncontrado: false })
        setCantidades({})
        setAgregado(null)
        if (evento.lugarId) {
          obtenerLugar(evento.lugarId, { signal: controlador.signal })
            .then((datos) => !controlador.signal.aborted && setLugar(datos))
            .catch(() => {}) // el lugar es opcional: sin él solo se pierden coordenadas y nombre
        }
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        const noEncontrado = error?.status === 404
        setEstado({
          evento: null,
          cargando: false,
          noEncontrado,
          error: noEncontrado ? null : error?.message || 'No se pudo cargar el evento',
        })
      })
    return () => controlador.abort()
  }, [id, intento])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  const { evento, cargando, error, noEncontrado } = estado

  if (cargando || error) {
    return (
      <div className="ui-pagina">
        <EstadoConsulta cargando={cargando} error={error} onReintentar={reintentar} textoCarga="Cargando evento…" />
      </div>
    )
  }

  if (noEncontrado || !evento) {
    return (
      <div className="ui-pagina">
        <div className="estado-consulta">
          <p>Evento no encontrado</p>
          <Boton to="/" variante="secundario">Volver al inicio</Boton>
        </div>
      </div>
    )
  }

  const opciones = opcionesDeEntrada(evento)
  const gratis = !evento.cobraEntrada
  const sinEntradas = !gratis && opciones.length === 0
  const cantidad = cantidadSeleccion(opciones, cantidades)
  const cta = estadoCta({ cantidad, total: totalSeleccion(opciones, cantidades), gratis, sinEntradas, agregado })
  const mapa = urlMapa(evento, lugar)
  const nombreLugar = lugar?.nombre || evento.lugarNombre
  const tipoLugar = lugaresData.find((l) => l.tipoLugar === evento.tipoLugar)
  const conEdad = evento.verificacionEdad && evento.edadMinima > 0
  const desde = precioDesde(evento)

  const cambiarCantidad = (nombre, nueva) => {
    clearTimeout(temporizadorAgregado.current)
    setAgregado(null)
    setCantidades((actuales) => ({ ...actuales, [nombre]: nueva }))
  }

  const alPulsarCta = () => {
    if (cta.vacio) {
      // Sin entradas elegidas el CTA lleva a los talones en vez de quedar muerto
      const selector = document.getElementById('titulo-entradas')
      selector?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      selector?.closest('section')?.querySelector('button')?.focus({ preventScroll: true })
      return
    }
    if (agregado) {
      navigate('/carrito')
      return
    }
    if (!autenticado) {
      navigate(`/login?redirect=/evento/${evento.id}`)
      return
    }
    const items = itemsSeleccion(evento.id, opciones, cantidades)
    if (items.length === 0) return
    items.forEach(agregar)
    setCantidades({})
    setAgregado(items.length === 1 ? `${items[0].cantidad} × ${items[0].tipoEntrada}` : `${cantidad} entradas`)
    clearTimeout(temporizadorAgregado.current)
    temporizadorAgregado.current = setTimeout(() => setAgregado(null), DURACION_AGREGADO_MS)
  }
  const ctaConAccion = { ...cta, onClick: alPulsarCta }
  const generos = chipsGeneros(evento)
  const direccion = evento.ubicacion?.direccion || lugar?.direccion

  const celdas = [
    { etiqueta: 'Cuándo', valor: fechaDatoClave(evento.fechaEvento), detalle: evento.horaEvento ? `${evento.horaEvento} h` : null },
    { etiqueta: 'Entrada', valor: desde === null ? null : desde === 0 ? 'Gratis' : `desde ${formatearPrecio(desde)}` },
    { etiqueta: 'Edad', valor: conEdad ? `+${evento.edadMinima}` : 'Todo público' },
  ]

  return (
    <div className={`ui-pagina ui-evento-detalle${esEscritorio ? '' : ` ui-evento-detalle--con-barra${autenticado ? '' : ' ui-evento-detalle--abajo'}`}`}>
      <div className="ui-evento-detalle__layout">
        <div className="ui-evento-detalle__principal">
          <div className="ui-evento-hero">
            <PilaFotos evento={evento} />
            <div className="ui-evento-hero__info">
              <div className="ui-chips ui-evento-hero__chips">
                {tipoLugar && (
                  <span className="ui-chip-dato">
                    <Icono nombre={tipoLugar.tipoLugar} tamanio={14} />
                    {tipoLugar.label}
                  </span>
                )}
                {generos.visibles.map((g) => (
                  <span key={g} className="ui-chip-dato">{g}</span>
                ))}
                {generos.resto > 0 && <span className="ui-chip-dato" aria-label={`${generos.resto} géneros más`}>{`+${generos.resto}`}</span>}
                {conEdad && <span className="ui-chip-dato">{`+${evento.edadMinima}`}</span>}
              </div>

              <h1>{evento.titulo}</h1>
              {nombreLugar && (
                <p className="ui-evento-detalle__lugar">
                  <Icono nombre="pin" />
                  {evento.lugarId ? <Link to={`/lugar/${evento.lugarId}`}>{nombreLugar}</Link> : nombreLugar}
                  {lugar?.verificado && <TickVerificado tamanio="sm" />}
                </p>
              )}

              <DatosClave celdas={celdas} />

              <div className="ui-acciones-par">
                <BotonMeGusta evento={evento} ancho />
                <Boton variante="secundario" onClick={() => setCompartirAbierto(true)}>
                  <Icono nombre="compartir" />
                  Compartir
                </Boton>
              </div>

              {autenticado && <AmigosVan eventoId={evento.id} />}
            </div>
          </div>

          {evento.contenido && (
            <section className="ui-evento-detalle__descripcion" aria-labelledby="titulo-descripcion">
              <h2 id="titulo-descripcion">Descripción</h2>
              <TextoExpandible texto={evento.contenido} />
            </section>
          )}

          {!esEscritorio && (
            <section className="ui-entradas" aria-labelledby="titulo-entradas">
              <h2 id="titulo-entradas">Elegí tus entradas</h2>
              <SelectorEntradas opciones={opciones} gratis={gratis} cantidades={cantidades} onCambiar={cambiarCantidad} />
            </section>
          )}

          {(mapa || direccion) && (
            <section className="ui-evento-detalle__ubicacion" aria-labelledby="titulo-ubicacion">
              <h2 id="titulo-ubicacion">Ubicación</h2>
              <div className="ui-evento-detalle__ubicacion-fila">
                {direccion && <p>{direccion}</p>}
                {mapa && (
                  <a className="ui-boton ui-boton--secundario" href={mapa} target="_blank" rel="noopener noreferrer" aria-label="Cómo llegar: ver ubicación en el mapa">
                    Cómo llegar
                  </a>
                )}
              </div>
            </section>
          )}

          <EventosRelacionados evento={evento} nombreLugar={nombreLugar} />
        </div>

        {esEscritorio && (
          <aside className="ui-evento-detalle__lateral" aria-label="Comprar entradas">
            <TarjetaCompra
              evento={evento}
              opciones={opciones}
              gratis={gratis}
              cantidades={cantidades}
              onCambiar={cambiarCantidad}
              cta={ctaConAccion}
              tema={tema}
            />
          </aside>
        )}
      </div>

      {!esEscritorio && (
        <BarraAccionEvento evento={evento} cta={ctaConAccion} tema={tema} sinBarraInferior={!autenticado} />
      )}

      {compartirAbierto && <HojaCompartir evento={evento} lugarNombre={nombreLugar} onCerrar={() => setCompartirAbierto(false)} />}
    </div>
  )
}

export default DetalleEvento
