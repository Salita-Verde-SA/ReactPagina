import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { obtenerLugar, proximosEventosDeLugar, amigosEnLugar } from '../services/lugaresService'
import { LOCALIDADES } from '../context/LocalidadContext'
import { useAuth } from '../context/AuthContext'
import EstadoConsulta from '../components/EstadoConsulta'
import TextoExpandible from '../components/evento/TextoExpandible'
import SeguirLugar from '../components/social/SeguirLugar'
import { useToast } from '../components/feedback/Toast'
import AgendaEventos from '../components/ui/AgendaEventos'
import Boton from '../components/ui/Boton'
import BotonCircular from '../components/ui/BotonCircular'
import Icono from '../components/ui/Icono'
import TickVerificado from '../components/ui/TickVerificado'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import VideoLugar from '../components/ui/VideoLugar'
import { lugaresData } from '../utils/catalogos'
import { textoAmigos } from '../utils/amigosLugar'
import { horarioDeHoy, textoHorario } from '../utils/horarios'
import { urlImagen } from '../utils/imagenes'
import '../css/ui/pagina.css'
import '../css/paginas/lugar.css'

const EVENTOS_INICIALES = { items: [], pagina: -1, totalPaginas: 0, cargando: true, error: null }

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

/** Línea agregada de amigos del lugar: solo con sesión, sin nombres ni avatares, oculta si no hay ninguno. */
function AmigosDelLugar({ lugarId }) {
  const { autenticado } = useAuth()
  const [conteo, setConteo] = useState(null)

  useEffect(() => {
    if (!autenticado) return undefined
    const controlador = new AbortController()
    Promise.resolve()
      .then(() => amigosEnLugar(lugarId, { signal: controlador.signal }))
      .then((datos) => !controlador.signal.aborted && setConteo(datos))
      .catch(() => {}) // dato accesorio: si falla, no se muestra
    return () => controlador.abort()
  }, [autenticado, lugarId])

  const texto = autenticado ? textoAmigos(conteo ?? {}) : ''
  if (!texto) return null
  return <p className="ui-lugar-detalle__amigos"><Icono nombre="amigos" tamanio={18} />{texto}</p>
}

/** Cabecera visual: video, o primera foto, o logo ampliado, o el ícono del tipo de lugar. */
function PortadaLugar({ lugar, foto, logo }) {
  if (lugar.video) {
    return (
      <div className="ui-lugar-portada">
        <VideoLugar lugar={lugar} portada={foto ?? logo} />
      </div>
    )
  }
  return (
    <div className="ui-lugar-portada">
      {foto ? (
        <img className="ui-lugar-portada__img" src={foto} alt="" />
      ) : logo ? (
        <img className="ui-lugar-portada__img ui-lugar-portada__img--logo" src={logo} alt="" />
      ) : (
        <span className="ui-lugar-portada__icono"><Icono nombre={lugar.tipo} tamanio={48} /></span>
      )}
    </div>
  )
}

/** Página pública de un lugar: portada, datos, horarios, amigos (agregado) y próximos eventos en agenda. */
function PaginaLugar() {
  const { id } = useParams()
  const { avisar } = useToast()
  const { autenticado } = useAuth()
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

  const compartir = () => {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => avisar({ tipo: 'exito', texto: 'Copiamos el enlace del lugar.' }))
      .catch(() => avisar({ tipo: 'error', texto: 'No pudimos copiar el enlace.' }))
  }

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
  const logo = urlImagen(lugar.logo)
  const fotos = (lugar.fotos ?? []).map(urlImagen).filter(Boolean)
  const mapa = urlMapa(lugar)
  const horarios = lugar.horarios ?? []
  const hoy = horarioDeHoy(horarios)
  const telefono = lugar.telefono?.trim()
  const hayMas = eventos.pagina + 1 < eventos.totalPaginas

  return (
    <div className="ui-pagina ui-lugar-detalle">
      <PortadaLugar lugar={lugar} foto={fotos[0] ?? null} logo={logo} />

      <header className="ui-lugar-detalle__cabecera">
        {logo ? (
          <img className="ui-lugar-detalle__logo" src={logo} alt={`Logo de ${lugar.nombre}`} />
        ) : (
          <span className="ui-lugar-detalle__logo ui-lugar-detalle__logo--icono"><Icono nombre={lugar.tipo} tamanio={36} /></span>
        )}
        <div>
          <div className="ui-lugar-detalle__nombre">
            <h1>{lugar.nombre}</h1>
            {lugar.verificado && <TickVerificado tamanio="lg" />}
          </div>
          <p className="ui-lugar-detalle__sub">{[tipo, localidad].filter(Boolean).join(' · ')}</p>
        </div>
      </header>

      <div className="ui-lugar-detalle__acciones">
        {mapa && (
          <a className="ui-boton ui-boton--secundario" href={mapa} target="_blank" rel="noopener noreferrer" aria-label="Cómo llegar: ver en el mapa">
            Cómo llegar
          </a>
        )}
        <SeguirLugar lugarId={lugar.id} autenticado={autenticado} seguidoresIniciales={lugar.estadisticas?.totalSeguidores ?? 0} />
        <BotonCircular etiqueta="Compartir lugar" icono="compartir" onClick={compartir} />
      </div>

      <AmigosDelLugar lugarId={lugar.id} />

      {lugar.descripcion && <TextoExpandible texto={lugar.descripcion} />}

      <div className="ui-lugar-detalle__layout">
        <aside className="ui-lugar-detalle__datos">
          {horarios.length > 0 && (
            <section aria-labelledby="titulo-horarios">
              <h2 id="titulo-horarios" className="solo-lectores">Horarios de atención</h2>
              <p className="ui-lugar-detalle__hoy">
                <strong>Hoy</strong> <span>{hoy ? textoHorario(hoy) : 'Cerrado'}</span>
              </p>
              <details className="ui-lugar-detalle__horarios-detalle">
                <summary>Ver todos los horarios</summary>
                <ul className="ui-lugar-detalle__horarios" aria-label="Horarios">
                  {horarios.map((h) => (
                    <li key={`${h.dia}-${h.apertura}`}>
                      <strong>{h.dia}</strong> <span>{h.apertura} – {h.cierre}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          )}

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
        </aside>

        <div className="ui-lugar-detalle__principal">
          <section>
            <SeccionCabecera titulo="Próximos eventos" />
            <EstadoConsulta
              cargando={eventos.cargando && eventos.items.length === 0}
              error={eventos.error}
              vacio={!eventos.cargando && !eventos.error && eventos.items.length === 0}
              mensajeVacio="Este lugar no tiene eventos programados por ahora."
              onReintentar={reintentarEventos}
            />
            {eventos.items.length > 0 && <AgendaEventos eventos={eventos.items} maximo={eventos.items.length} />}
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
        </div>
      </div>
    </div>
  )
}

export default PaginaLugar
