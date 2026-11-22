import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ModalContext } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
import { obtenerEvento } from '../services/eventosService'
import { obtenerLugar } from '../services/lugaresService'
import { agregar } from '../services/carritoLocal'
import { useEventos } from '../hooks/useEventos'
import EstadoConsulta from '../components/EstadoConsulta'
import EventoCard from '../components/EventoCard'
import { BorderBeam } from 'border-beam'
import { useTemaActual } from '../hooks/useTemaActual'
import AmigosVan from '../components/social/AmigosVan'
import AsistenciaEvento from '../components/social/AsistenciaEvento'
import BotonMeGusta from '../components/social/BotonMeGusta'
import Boton from '../components/ui/Boton'
import Cantidad from '../components/ui/Cantidad'
import ChipFecha from '../components/ui/ChipFecha'
import Icono from '../components/ui/Icono'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import { urlPortada, formatearFechaEvento } from '../utils/imagenes'

import '../css/ui/pagina.css'
import '../css/paginas/evento.css'

const MAX_ENTRADAS = 10

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 }).format(value)

/** Opciones de entrada del evento: las reales de `tiposEntrada`, o gratuitas si `cobraEntrada` es falso. */
function opcionesDeEntrada(evento) {
  const tipos = Array.isArray(evento.tiposEntrada) ? evento.tiposEntrada : []
  if (!evento.cobraEntrada) {
    return (tipos.length ? tipos : [{ nombre: 'General' }]).map((t) => ({ nombre: t.nombre, precio: 0 }))
  }
  return tipos.map((t) => ({ nombre: t.nombre, precio: Number(t.precio) || 0 }))
}

/** Enlace del mapa: `linkUbicacion`, o las coordenadas del lugar; `null` si no hay ninguno. */
function urlMapa(evento, lugar) {
  if (evento.linkUbicacion?.trim()) return evento.linkUbicacion.trim()
  if (Number.isFinite(lugar?.latitud) && Number.isFinite(lugar?.longitud)) {
    return `https://www.google.com/maps?q=${lugar.latitud},${lugar.longitud}`
  }
  return null
}

/** Otros próximos eventos de la misma localidad (datos reales de la API). */
function MasEventos({ evento }) {
  const { datos } = useEventos({ localidad: evento.localidad, orden: 'fecha', size: 5 })
  const otros = (datos?.contenido ?? []).filter((e) => e.id !== evento.id).slice(0, 4)
  if (otros.length === 0) return null
  return (
    <section className="ui-evento-detalle__mas">
      <SeccionCabecera titulo="Más eventos" />
      <div className="ui-grilla-eventos">
        {otros.map((otro) => (
          <EventoCard key={otro.id} evento={otro} />
        ))}
      </div>
    </section>
  )
}

function DetalleEvento() {
  const { id } = useParams()
  const { showModal } = useContext(ModalContext)
  const { autenticado } = useAuth()
  const navigate = useNavigate()
  const tema = useTemaActual()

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
  const totalPrice = seleccionada ? seleccionada.precio * quantity : 0
  const mapa = urlMapa(evento, lugar)
  const nombreLugar = lugar?.nombre || evento.lugarNombre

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

  return (
    <div className="ui-pagina ui-evento-detalle">
      <div className="ui-evento-detalle__cabecera">
        <div className="ui-evento-detalle__foto">
          <img src={urlPortada(evento)} alt={evento.titulo} />
          <ChipFecha fecha={evento.fechaEvento} />
        </div>

        <div className="ui-evento-detalle__info">
          <h1>{evento.titulo}</h1>

          <div className="ui-evento-detalle__datos">
            <p>{formatearFechaEvento(evento.fechaEvento)}</p>
            {evento.horaEvento && <p>Horario: {evento.horaEvento}hs</p>}
            {evento.verificacionEdad && evento.edadMinima > 0 && <p>Edad mínima: +{evento.edadMinima}</p>}
            {nombreLugar && (
              <p className="ui-evento-detalle__lugar">
                <Icono nombre="pin" />
                {evento.lugarId ? <Link to={`/lugar/${evento.lugarId}`}>{nombreLugar}</Link> : nombreLugar}
              </p>
            )}
          </div>

          <div className="ui-evento-detalle__acciones">
            <AsistenciaEvento evento={evento} />
            <BotonMeGusta evento={evento} />
            <Boton onClick={handleShare}>Compartir</Boton>
            {mapa && (
              <a className="ui-boton ui-boton--secundario" href={mapa} target="_blank" rel="noopener noreferrer" aria-label="Ver ubicación en el mapa">
                Ver ubicación
              </a>
            )}
          </div>

          {autenticado && <AmigosVan eventoId={evento.id} />}

          {evento.contenido && (
            <div className="ui-evento-detalle__descripcion">
              <h2>Descripción</h2>
              <p>{evento.contenido}</p>
            </div>
          )}

          <section className="ui-entradas" aria-labelledby="titulo-entradas">
            <h2 id="titulo-entradas">Seleccioná tus entradas</h2>
            <div className="ui-entradas__tipos">
              {opciones.map((ticket) => (
                <button
                  key={ticket.nombre}
                  type="button"
                  className="ui-entrada"
                  aria-pressed={tipoElegido === ticket.nombre}
                  onClick={() => setTipoElegido(ticket.nombre)}
                >
                  <span className="ui-entrada__nombre">{ticket.nombre}</span>
                  <span className="ui-entrada__precio">{gratis ? 'Gratis' : formatCurrency(ticket.precio)}</span>
                </button>
              ))}
            </div>

            <div className="ui-entradas__cantidad">
              <span>Cantidad</span>
              <Cantidad valor={quantity} min={1} max={MAX_ENTRADAS} onCambio={setQuantity} etiqueta="entradas" />
            </div>

            <div className="ui-entradas__pie">
              <p className="ui-entradas__total">
                <span>Total</span>
                <strong>{gratis ? 'Gratis' : formatCurrency(totalPrice)}</strong>
              </p>
              <BorderBeam size="pulse-inner" colorVariant="mono" strength={0.7} theme={tema} active={Boolean(seleccionada)} className="ui-haz ui-haz--cta">
                <button type="button" className="ui-boton ui-boton--primario ui-entradas__cta" onClick={handleAddToCart} disabled={!seleccionada}>
                  Agregar al carrito
                </button>
              </BorderBeam>
            </div>
          </section>
        </div>
      </div>

      <MasEventos evento={evento} />
    </div>
  )
}

export default DetalleEvento
