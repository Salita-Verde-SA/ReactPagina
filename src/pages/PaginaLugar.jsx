import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { LOCALIDADES } from '../context/LocalidadContext'
import EventoCard from '../components/EventoCard'
import EstadoConsulta from '../components/EstadoConsulta'
import Boton from '../components/ui/Boton'
import Insignia from '../components/ui/Insignia'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import { lugaresData } from '../utils/catalogos'
import '../css/ui/pagina.css'
import '../css/paginas/lugar.css'

const EVENTOS_INICIALES = { items: [], pagina: -1, totalPaginas: 0, cargando: true, error: null }

/** Imagen de lugar: solo rutas del sitio o URLs http(s). */
function srcImagen(valor) {
  if (typeof valor !== 'string' || !valor.trim()) return null
  return valor.startsWith('/') || /^https?:\/\//i.test(valor) ? encodeURI(valor) : null
}

/** Enlace de mapa: por coordenadas, o por dirección si no hay; `null` si no hay ninguna. */
function urlMapa(lugar) {
  if (Number.isFinite(lugar.latitud) && Number.isFinite(lugar.longitud)) {
    return `https://www.google.com/maps?q=${lugar.latitud},${lugar.longitud}`
  }
  if (lugar.direccion?.trim()) {
    return `https://www.google.com/maps?q=${encodeURIComponent(lugar.direccion.trim())}`
  }
  return null
}

/** Página pública de un lugar: datos, mapa y próximos eventos paginados con "Ver más". */
function PaginaLugar() {
  const { id } = useParams()
  const [estado, setEstado] = useState({ lugar: null, cargando: true, error: null, noEncontrado: false })
  const [intento, setIntento] = useState(0)
  const [eventos, setEventos] = useState(EVENTOS_INICIALES)
  const [pedido, setPedido] = useState({ pagina: 0, n: 0 })

  useEffect(() => {
    const controlador = new AbortController()
    setEstado({ lugar: null, cargando: true, error: null, noEncontrado: false })
    setEventos(EVENTOS_INICIALES)
    setPedido({ pagina: 0, n: 0 })
    obtenerLugar(id, { signal: controlador.signal })
      .then((lugar) => {
        if (!controlador.signal.aborted) setEstado({ lugar, cargando: false, error: null, noEncontrado: false })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        const noEncontrado = error?.status === 404
        setEstado({
          lugar: null,
          cargando: false,
          noEncontrado,
          error: noEncontrado ? null : error?.message || 'No se pudo cargar el lugar',
        })
      })
    return () => controlador.abort()
  }, [id, intento])

  const { lugar, cargando, error, noEncontrado } = estado
  const lugarId = lugar?.id

  useEffect(() => {
    if (!lugarId) return
    const controlador = new AbortController()
    setEventos((previo) => ({ ...previo, cargando: true, error: null }))
    proximosEventosDeLugar(lugarId, pedido.pagina, { signal: controlador.signal })
      .then((datos) => {
        if (controlador.signal.aborted) return
        setEventos((previo) => ({
          items: pedido.pagina === 0 ? datos.contenido : [...previo.items, ...datos.contenido],
          pagina: datos.pagina ?? pedido.pagina,
          totalPaginas: datos.totalPaginas ?? 0,
          cargando: false,
          error: null,
        }))
      })
      .catch((falla) => {
        if (controlador.signal.aborted || falla?.name === 'AbortError') return
        setEventos((previo) => ({ ...previo, cargando: false, error: falla?.message || 'No se pudieron cargar los eventos' }))
      })
    return () => controlador.abort()
  }, [lugarId, pedido])

  const verMas = useCallback(() => setPedido((p) => ({ pagina: eventos.pagina + 1, n: p.n + 1 })), [eventos.pagina])
  const reintentarEventos = useCallback(
    () => setPedido((p) => ({ pagina: Math.max(eventos.pagina + 1, 0), n: p.n + 1 })),
    [eventos.pagina]
  )

  if (cargando || error) {
    return (
      <div className="ui-pagina">
        <EstadoConsulta cargando={cargando} error={error} onReintentar={() => setIntento((n) => n + 1)} textoCarga="Cargando lugar…" />
      </div>
    )
  }

  if (noEncontrado || !lugar) {
    return (
      <div className="ui-pagina">
        <div className="estado-consulta">
          <p>Lugar no encontrado</p>
          <Boton to="/" variante="secundario">Volver al inicio</Boton>
        </div>
      </div>
    )
  }

  const tipo = lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label
  const localidad = LOCALIDADES.find((l) => l.id === lugar.localidad)?.nombre ?? lugar.localidad
  const logo = srcImagen(lugar.logo)
  const fotos = (lugar.fotos ?? []).map(srcImagen).filter(Boolean)
  const mapa = urlMapa(lugar)
  const horarios = lugar.horarios ?? []
  const telefono = lugar.telefono?.trim()
  const hayMas = eventos.pagina + 1 < eventos.totalPaginas

  return (
    <div className="ui-pagina ui-lugar-detalle">
      <header className="ui-lugar-detalle__cabecera">
        {logo && <img className="ui-lugar-detalle__logo" src={logo} alt={`Logo de ${lugar.nombre}`} />}
        <div>
          <h1>{lugar.nombre}</h1>
          <p className="ui-lugar-detalle__sub">{[tipo, localidad].filter(Boolean).join(' · ')}</p>
          {lugar.verificado && <Insignia variante="verificado">Lugar verificado</Insignia>}
        </div>
      </header>

      {lugar.descripcion && <p className="ui-lugar-detalle__descripcion">{lugar.descripcion}</p>}

      <ul className="ui-lugar-detalle__filas">
        {lugar.direccion && <li>{lugar.direccion}</li>}
        {lugar.capacidad > 0 && <li>Capacidad: {lugar.capacidad} personas</li>}
        {telefono && (
          <li>
            <a href={`tel:${telefono.replace(/[^\d+]/g, '')}`}>{telefono}</a>
          </li>
        )}
        {lugar.email?.trim() && (
          <li>
            <a href={`mailto:${lugar.email.trim()}`}>{lugar.email.trim()}</a>
          </li>
        )}
        {lugar.sitioWeb?.trim() && (
          <li>
            <a href={lugar.sitioWeb.trim()} target="_blank" rel="noopener noreferrer">
              {lugar.sitioWeb.trim()}
            </a>
          </li>
        )}
      </ul>
      {mapa && (
        <a className="ui-boton ui-boton--secundario ui-lugar-detalle__mapa" href={mapa} target="_blank" rel="noopener noreferrer">
          Ver en el mapa
        </a>
      )}

      {horarios.length > 0 && (
        <section>
          <SeccionCabecera titulo="Horarios" />
          <ul className="ui-lugar-detalle__horarios" aria-label="Horarios">
            {horarios.map((h) => (
              <li key={`${h.dia}-${h.apertura}`}>
                <strong>{h.dia}</strong> <span>{h.apertura} – {h.cierre}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fotos.length > 0 && (
        <section>
          <SeccionCabecera titulo="Fotos" />
          <div className="ui-lugar-detalle__fotos">
            {fotos.map((src, i) => (
              <img key={src} src={src} alt={`Foto ${i + 1} de ${lugar.nombre}`} />
            ))}
          </div>
        </section>
      )}

      <section>
        <SeccionCabecera titulo="Próximos eventos" />
        <EstadoConsulta
          cargando={eventos.cargando && eventos.items.length === 0}
          error={eventos.error}
          vacio={!eventos.cargando && !eventos.error && eventos.items.length === 0}
          mensajeVacio="Este lugar no tiene eventos programados por ahora."
          onReintentar={reintentarEventos}
        />
        {eventos.items.length > 0 && (
          <div className="ui-grilla-eventos">
            {eventos.items.map((evento) => (
              <EventoCard key={evento.id} evento={evento} />
            ))}
          </div>
        )}
        {eventos.items.length > 0 && eventos.error && (
          <p className="ui-lugar-detalle__sub" role="alert">{eventos.error}</p>
        )}
        {hayMas && eventos.items.length > 0 && (
          <div className="ui-paginacion">
            <Boton onClick={verMas} disabled={eventos.cargando}>
              Ver más
            </Boton>
          </div>
        )}
      </section>
    </div>
  )
}

export default PaginaLugar
