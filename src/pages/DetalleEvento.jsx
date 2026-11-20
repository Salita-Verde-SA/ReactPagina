import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ModalContext } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
import { obtenerEvento } from '../services/eventosService'
import { obtenerLugar } from '../services/lugaresService'
import { agregar } from '../services/carritoLocal'
import { useEventos } from '../hooks/useEventos'
import EstadoConsulta from '../components/EstadoConsulta'
import { urlPortada, formatearFechaEvento } from '../utils/imagenes'

import '../css/ProfileUser/VistaPrevia.css'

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
    <div className="recommendedEvents">
      <h2 className="sectionTitle">Más eventos</h2>
      <div className="eventGrid">
        {otros.map((otro) => (
          <Link key={otro.id} to={`/evento/${otro.id}`} className="eventCard">
            <div className="eventCard__imageContainer">
              <img src={urlPortada(otro)} alt={otro.titulo} className="eventCard__image" />
            </div>
            <div className="eventCard__info">
              <h4 className="eventCard__title">{otro.titulo}</h4>
              <p className="eventCard__type">{otro.genero}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function DetalleEvento() {
  const { id } = useParams()
  const { showModal } = useContext(ModalContext)
  const { autenticado } = useAuth()
  const navigate = useNavigate()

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
      <div className="eventPageLayout">
        <EstadoConsulta cargando={cargando} error={error} onReintentar={reintentar} textoCarga="Cargando evento…" />
      </div>
    )
  }

  if (noEncontrado || !evento) {
    return (
      <div className="eventPageLayout">
        <div className="estado-consulta">
          <p>Evento no encontrado</p>
          <Link to="/">Volver al inicio</Link>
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

  const handleDecrement = () => setQuantity((q) => Math.max(1, q - 1))
  const handleIncrement = () => setQuantity((q) => Math.min(MAX_ENTRADAS, q + 1))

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
    <div className="eventPageLayout">
      <div className="eventDetailsHeader">
        <div className="eventImageContainer">
          <img src={urlPortada(evento)} alt={evento.titulo} className="eventBannerImage" />
        </div>

        <div className="eventInfoContainer">
          <div className="eventActionButtons">
            <button className="actionButton" onClick={handleShare}>
              Compartir <i className="fa-solid fa-share-nodes"></i>
            </button>
          </div>

          <h1>{evento.titulo}</h1>

          <div className="eventTimeInfo">
            <p><strong>{formatearFechaEvento(evento.fechaEvento)}</strong></p>
            {evento.horaEvento && <p><strong>Horario: {evento.horaEvento}hs</strong></p>}
            {evento.verificacionEdad && evento.edadMinima > 0 && <p><strong>Edad mínima: +{evento.edadMinima}</strong></p>}
          </div>

          {nombreLugar && (
            <p className="eventVenue">
              <i className="fa-solid fa-location-dot"></i>{' '}
              {evento.lugarId ? <Link to={`/lugar/${evento.lugarId}`}>{nombreLugar}</Link> : nombreLugar}
            </p>
          )}

          {mapa && (
            <a className="locationButton" href={mapa} target="_blank" rel="noopener noreferrer" aria-label="Ver ubicación en el mapa">
              <i className="fa-solid fa-location-dot"></i> Ver ubicación
            </a>
          )}

          <div className="eventDescription">
            <p><strong>Descripción:</strong></p>
            <p>{evento.contenido}</p>
          </div>

          <div className="ticketSelection">
            <h3>Seleccione los tickets</h3>

            <div className="ticketOptions">
              <div className="ticketTypeSelector">
                {opciones.map((ticket) => (
                  <button
                    key={ticket.nombre}
                    className={`ticketOptionButton ${tipoElegido === ticket.nombre ? 'active' : ''}`}
                    onClick={() => setTipoElegido(ticket.nombre)}
                  >
                    <span className="ticketName">{ticket.nombre}</span>
                    <span className="ticketPrice">{gratis ? 'Gratis' : formatCurrency(ticket.precio)}</span>
                  </button>
                ))}
              </div>

              <div className="ticketQuantity">
                <span>Cantidad:</span>
                <div className="quantityCounter">
                  <button className="counterButton" onClick={handleDecrement} disabled={quantity <= 1}>-</button>
                  <span className="counterValue">{quantity}</span>
                  <button className="counterButton" onClick={handleIncrement} disabled={quantity >= MAX_ENTRADAS}>+</button>
                </div>
              </div>
            </div>

            <div className="cartActions">
              <div className="totalPriceContainer">
                <span className="totalLabel">Total:</span>
                <span className="totalAmount">{gratis ? 'Gratis' : formatCurrency(totalPrice)}</span>
              </div>
              <button className="addToCartButton" onClick={handleAddToCart} disabled={!seleccionada}>
                <i className="fa-solid fa-cart-shopping"></i> Agregar al carrito
              </button>
            </div>
          </div>
        </div>
      </div>

      <MasEventos evento={evento} />
    </div>
  )
}

export default DetalleEvento
