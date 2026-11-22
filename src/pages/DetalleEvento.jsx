import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ModalContext } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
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
import SelectorEntradas from '../components/evento/SelectorEntradas'
import TarjetaCompra from '../components/evento/TarjetaCompra'
import TextoExpandible from '../components/evento/TextoExpandible'
import Boton from '../components/ui/Boton'
import BotonCircular from '../components/ui/BotonCircular'
import Carrusel from '../components/ui/Carrusel'
import ChipFecha from '../components/ui/ChipFecha'
import Icono from '../components/ui/Icono'
import TickVerificado from '../components/ui/TickVerificado'
import { lugaresData } from '../utils/catalogos'
import { formatearPrecio, opcionesDeEntrada, precioDesde, totalEntradas } from '../utils/entradas'
import { formatearFechaEvento, urlPortada } from '../utils/imagenes'

import '../css/ui/pagina.css'
import '../css/paginas/evento.css'

const RELACIONADOS = 8

/** Enlace del mapa: `linkUbicacion`, o las coordenadas del lugar; `null` si no hay ninguno. */
function urlMapa(evento, lugar) {
  if (evento.linkUbicacion?.trim()) return evento.linkUbicacion.trim()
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
    if (evento.genero) filtros.genero = evento.genero
    const pedidoParecidos = evento.tipoLugar || evento.genero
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
  }, [evento.id, evento.lugarId, evento.tipoLugar, evento.genero])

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
  const { showModal } = useContext(ModalContext)
  const { autenticado } = useAuth()
  const navigate = useNavigate()
  const tema = useTemaActual()
  const esEscritorio = useAnchoMinimo(1024)

  const [estado, setEstado] = useState({ evento: null, cargando: true, error: null, noEncontrado: false })
  const [lugar, setLugar] = useState(null)
  const [intento, setIntento] = useState(0)
  const [tipoElegido, setTipoElegido] = useState(null)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    const controlador = new AbortController()
    setEstado({ evento: null, cargando: true, error: null, noEncontrado: false })
    setLugar(null)
    obtenerEvento(id, { signal: controlador.signal })
      .then((evento) => {
        if (controlador.signal.aborted) return
        setEstado({ evento, cargando: false, error: null, noEncontrado: false })
        setTipoElegido(opcionesDeEntrada(evento)[0]?.nombre ?? null)
        setQuantity(1)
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
  const seleccionada = opciones.find((o) => o.nombre === tipoElegido)
  const gratis = !evento.cobraEntrada
  const sinEntradas = !gratis && opciones.length === 0
  const total = totalEntradas(opciones, tipoElegido, quantity)
  const totalTexto = gratis ? 'Gratis' : formatearPrecio(total)
  const mapa = urlMapa(evento, lugar)
  const nombreLugar = lugar?.nombre || evento.lugarNombre
  const tipoLugar = lugaresData.find((l) => l.tipoLugar === evento.tipoLugar)
  const conEdad = evento.verificacionEdad && evento.edadMinima > 0
  const desde = precioDesde(evento)

  const handleShare = () => {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => showModal('Enlace Copiado', '¡El enlace del evento ha sido copiado al portapapeles!', 'info'))
      .catch(() => showModal('Error al Copiar', 'No se pudo copiar el enlace automáticamente.', 'error'))
  }

  const handleAddToCart = () => {
    if (!autenticado) {
      navigate(`/login?redirect=/evento/${evento.id}`)
      return
    }
    if (!seleccionada) return
    agregar({ publicacionId: evento.id, tipoEntrada: seleccionada.nombre, cantidad: quantity })
    showModal(
      '¡Agregado al Carrito!',
      `${quantity} x ${seleccionada.nombre} para ${evento.titulo} añadido correctamente.`,
      'success'
    )
    setQuantity(1)
  }

  const celdas = [
    { etiqueta: 'Cuándo', valor: formatearFechaEvento(evento.fechaEvento), detalle: evento.horaEvento ? `${evento.horaEvento} h` : null },
    { etiqueta: 'Entrada', valor: desde === null ? null : desde === 0 ? 'Gratis' : `desde ${formatearPrecio(desde)}` },
    { etiqueta: 'Edad', valor: conEdad ? `+${evento.edadMinima}` : 'Todo público' },
  ]

  return (
    <div className={`ui-pagina ui-evento-detalle${esEscritorio ? '' : ` ui-evento-detalle--con-barra${autenticado ? '' : ' ui-evento-detalle--abajo'}`}`}>
      <div className="ui-evento-detalle__layout">
        <div className="ui-evento-detalle__principal">
          <div className="ui-evento-portada">
            <img className="ui-evento-portada__resplandor" src={urlPortada(evento)} alt="" aria-hidden="true" />
            <div className="ui-evento-portada__foto">
              <img src={urlPortada(evento)} alt={evento.titulo} />
              <div className="ui-evento-portada__acciones">
                <BotonMeGusta evento={evento} />
                <BotonCircular etiqueta="Compartir" icono="compartir" tamanio="sm" onClick={handleShare} />
              </div>
              <div className="ui-evento-portada__chips">
                <ChipFecha fecha={evento.fechaEvento} />
                {tipoLugar && (
                  <span className="ui-chip-vidrio">
                    <Icono nombre={tipoLugar.tipoLugar} tamanio={14} />
                    {tipoLugar.label}
                  </span>
                )}
                {conEdad && <span className="ui-chip-vidrio">{`+${evento.edadMinima}`}</span>}
              </div>
            </div>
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

          {autenticado && <AmigosVan eventoId={evento.id} />}

          {evento.contenido && (
            <section className="ui-evento-detalle__descripcion" aria-labelledby="titulo-descripcion">
              <h2 id="titulo-descripcion">Descripción</h2>
              <TextoExpandible texto={evento.contenido} />
            </section>
          )}

          {!esEscritorio && (
            <section className="ui-entradas" aria-labelledby="titulo-entradas">
              <h2 id="titulo-entradas">Seleccioná tus entradas</h2>
              <SelectorEntradas
                opciones={opciones}
                gratis={gratis}
                elegida={tipoElegido}
                onElegir={setTipoElegido}
                cantidad={quantity}
                onCantidad={setQuantity}
              />
            </section>
          )}

          {(mapa || lugar?.direccion) && (
            <section className="ui-evento-detalle__ubicacion" aria-labelledby="titulo-ubicacion">
              <h2 id="titulo-ubicacion">Ubicación</h2>
              <div className="ui-evento-detalle__ubicacion-fila">
                {lugar?.direccion && <p>{lugar.direccion}</p>}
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
              elegida={tipoElegido}
              onElegir={setTipoElegido}
              cantidad={quantity}
              onCantidad={setQuantity}
              totalTexto={totalTexto}
              sinEntradas={sinEntradas}
              onAgregar={handleAddToCart}
              tema={tema}
            />
          </aside>
        )}
      </div>

      {!esEscritorio && (
        <BarraAccionEvento evento={evento} totalTexto={totalTexto} sinEntradas={sinEntradas} onAgregar={handleAddToCart} tema={tema} sinBarraInferior={!autenticado} />
      )}
    </div>
  )
}

export default DetalleEvento
