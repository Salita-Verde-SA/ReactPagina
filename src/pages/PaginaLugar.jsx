import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { LOCALIDADES } from '../context/LocalidadContext'
import EventoCard from '../components/EventoCard'
import EstadoConsulta from '../components/EstadoConsulta'
import { lugaresData } from '../utils/catalogos'
import '../css/PaginasPublicas.css'
import '../css/PaginaLugar.css'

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
      <main className="pagina-publica">
        <div className="pagina-publica__panel">
          <EstadoConsulta cargando={cargando} error={error} onReintentar={() => setIntento((n) => n + 1)} textoCarga="Cargando lugar…" />
        </div>
      </main>
    )
  }

  if (noEncontrado || !lugar) {
    return (
      <main className="pagina-publica">
        <div className="pagina-publica__panel">
          <div className="estado-consulta">
            <p>Lugar no encontrado</p>
            <Link to="/">Volver al inicio</Link>
          </div>
        </div>
      </main>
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
    <main className="pagina-publica pagina-lugar">
      <div className="pagina-publica__panel lugar-cabecera">
        {logo && <img className="lugar-logo" src={logo} alt={`Logo de ${lugar.nombre}`} />}
        <div className="lugar-datos">
          <h1>{lugar.nombre}</h1>
          <p className="pagina-publica__sub">
            {[tipo, localidad].filter(Boolean).join(' · ')}
          </p>
          {lugar.descripcion && <p className="lugar-descripcion">{lugar.descripcion}</p>}
          <ul className="lugar-detalles">
            {lugar.direccion && (
              <li>
                <i className="bi bi-geo-alt"></i> {lugar.direccion}
              </li>
            )}
            {lugar.capacidad > 0 && (
              <li>
                <i className="bi bi-people"></i> Capacidad: {lugar.capacidad} personas
              </li>
            )}
            {telefono && (
              <li>
                <i className="bi bi-telephone"></i>{' '}
                <a href={`tel:${telefono.replace(/[^\d+]/g, '')}`}>{telefono}</a>
              </li>
            )}
            {lugar.email?.trim() && (
              <li>
                <i className="bi bi-envelope"></i> <a href={`mailto:${lugar.email.trim()}`}>{lugar.email.trim()}</a>
              </li>
            )}
            {lugar.sitioWeb?.trim() && (
              <li>
                <i className="bi bi-globe"></i>{' '}
                <a href={lugar.sitioWeb.trim()} target="_blank" rel="noopener noreferrer">
                  {lugar.sitioWeb.trim()}
                </a>
              </li>
            )}
          </ul>
          {mapa && (
            <a className="boton-publico lugar-mapa" href={mapa} target="_blank" rel="noopener noreferrer">
              <i className="bi bi-map"></i>&nbsp;Ver en el mapa
            </a>
          )}
        </div>
      </div>

      {(horarios.length > 0 || fotos.length > 0) && (
        <div className="pagina-publica__panel lugar-extra">
          {horarios.length > 0 && (
            <section>
              <h2>Horarios</h2>
              <ul className="lugar-horarios" aria-label="Horarios">
                {horarios.map((h) => (
                  <li key={`${h.dia}-${h.apertura}`}>
                    <strong>{h.dia}</strong> {h.apertura} – {h.cierre}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {fotos.length > 0 && (
            <section>
              <h2>Fotos</h2>
              <div className="lugar-fotos">
                {fotos.map((src, i) => (
                  <img key={src} src={src} alt={`Foto ${i + 1} de ${lugar.nombre}`} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <div className="pagina-publica__panel">
        <h2>Próximos eventos</h2>
        <EstadoConsulta
          cargando={eventos.cargando && eventos.items.length === 0}
          error={eventos.error}
          vacio={!eventos.cargando && !eventos.error && eventos.items.length === 0}
          mensajeVacio="Este lugar no tiene eventos programados por ahora."
          onReintentar={reintentarEventos}
        />
        {eventos.items.length > 0 && (
          <div className="grilla-eventos">
            {eventos.items.map((evento) => (
              <EventoCard key={evento.id} evento={evento} />
            ))}
          </div>
        )}
        {eventos.items.length > 0 && eventos.error && (
          <p className="pagina-publica__sub" role="alert">{eventos.error}</p>
        )}
        {hayMas && eventos.items.length > 0 && (
          <div className="paginacion-publica">
            <button type="button" className="boton-publico boton-publico--secundario" onClick={verMas} disabled={eventos.cargando}>
              Ver más
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default PaginaLugar
