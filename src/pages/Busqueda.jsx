import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalidad } from '../context/LocalidadContext'
import { useEventos } from '../hooks/useEventos'
import EventoCard from '../components/EventoCard'
import EstadoConsulta from '../components/EstadoConsulta'
import { lugaresData, todosLosGeneros } from '../utils/catalogos'
import { filtrosDesdeParams, paramsDesdeFiltros } from '../utils/filtrosBusqueda'
import '../css/PaginasPublicas.css'

const TAMANIO_PAGINA = 12
const TODAS_LAS_LOCALIDADES = 'TODAS'

const ORDENES = [
  { valor: '', etiqueta: 'Más próximos' },
  { valor: 'recientes', etiqueta: 'Recién publicados' },
  { valor: 'likes', etiqueta: 'Más likeados' },
  { valor: 'relevancia', etiqueta: 'Relevancia' },
]

/** Página de resultados: los filtros viven en la URL (`useSearchParams`) y cada cambio vuelve a la primera página. */
function Busqueda() {
  const [params, setParams] = useSearchParams()
  const { localidadActual, localidades } = useLocalidad()
  const filtros = filtrosDesdeParams(params)
  const generos = useMemo(() => todosLosGeneros(), [])

  // Campos de texto que se aplican al enviar el formulario (el resto se aplica al cambiar).
  const [texto, setTexto] = useState(filtros.q ?? '')
  const [precio, setPrecio] = useState(filtros.precioMax ?? '')
  useEffect(() => setTexto(params.get('q') ?? ''), [params])
  useEffect(() => setPrecio(params.get('precioMax') ?? ''), [params])

  const localidadElegida = filtros.localidad ?? localidadActual.id
  const consulta = { ...filtros, size: TAMANIO_PAGINA }
  if (localidadElegida === TODAS_LAS_LOCALIDADES) delete consulta.localidad
  else consulta.localidad = localidadElegida

  const { datos, cargando, error, reintentar } = useEventos(consulta)
  const eventos = datos?.contenido ?? []
  const paginaActual = filtros.page ?? 0
  const totalPaginas = datos?.totalPaginas ?? 0

  const aplicar = (cambios) => {
    setParams(paramsDesdeFiltros({ ...filtros, ...cambios, page: undefined }))
  }
  const irAPagina = (pagina) => {
    setParams(paramsDesdeFiltros({ ...filtros, page: pagina }))
  }
  const alEnviar = (evento) => {
    evento.preventDefault()
    aplicar({ q: texto, precioMax: precio })
  }
  const limpiar = () => setParams(new URLSearchParams())

  const cambia = (clave) => (evento) => aplicar({ [clave]: evento.target.value })

  return (
    <main className="pagina-publica pagina-busqueda">
      <div className="pagina-publica__panel">
        <h1>Buscar eventos</h1>
        <form className="filtros-busqueda" onSubmit={alEnviar} aria-label="Filtros de búsqueda">
          <label className="filtros-busqueda__campo filtros-busqueda__campo--texto" htmlFor="filtro-q">
            Texto
            <input id="filtro-q" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Evento, lugar, género…" />
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-tipo">
            Tipo de lugar
            <select id="filtro-tipo" value={filtros.tipoLugar ?? ''} onChange={cambia('tipoLugar')}>
              <option value="">Todos</option>
              {lugaresData.map((lugar) => (
                <option key={lugar.tipoLugar} value={lugar.tipoLugar}>{lugar.label}</option>
              ))}
            </select>
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-genero">
            Género
            <select id="filtro-genero" value={filtros.genero ?? ''} onChange={cambia('genero')}>
              <option value="">Todos</option>
              {generos.map((genero) => (
                <option key={genero.id} value={genero.id}>{genero.label}</option>
              ))}
            </select>
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-localidad">
            Localidad
            <select id="filtro-localidad" value={localidadElegida} onChange={cambia('localidad')}>
              <option value={TODAS_LAS_LOCALIDADES}>Todas</option>
              {localidades.map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.nombre}</option>
              ))}
            </select>
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-desde">
            Desde
            <input id="filtro-desde" type="date" value={filtros.desde ?? ''} onChange={cambia('desde')} />
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-hasta">
            Hasta
            <input id="filtro-hasta" type="date" value={filtros.hasta ?? ''} onChange={cambia('hasta')} />
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-precio">
            Precio máximo
            <input id="filtro-precio" type="number" min="0" step="100" inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="Sin límite" />
          </label>
          <label className="filtros-busqueda__campo" htmlFor="filtro-orden">
            Ordenar por
            <select id="filtro-orden" value={filtros.orden ?? ''} onChange={cambia('orden')}>
              {ORDENES.map((orden) => (
                <option key={orden.valor} value={orden.valor}>{orden.etiqueta}</option>
              ))}
            </select>
          </label>
          <div className="filtros-busqueda__acciones">
            <button type="submit" className="boton-publico">Buscar</button>
            <button type="button" className="boton-publico boton-publico--secundario" onClick={limpiar}>Limpiar filtros</button>
          </div>
        </form>
      </div>

      <div className="pagina-publica__panel">
        {!cargando && !error && datos && datos.totalElementos > 0 && (
          <p className="resumen-resultados pagina-publica__sub" aria-live="polite">
            {datos.totalElementos} {datos.totalElementos === 1 ? 'resultado' : 'resultados'}
          </p>
        )}
        <EstadoConsulta
          cargando={cargando}
          error={error}
          vacio={!cargando && !error && eventos.length === 0}
          mensajeVacio="No encontramos eventos con esos filtros."
          onReintentar={reintentar}
        />
        {!cargando && !error && eventos.length > 0 && (
          <>
            <div className="grilla-eventos">
              {eventos.map((evento) => (
                <EventoCard key={evento.id} evento={evento} />
              ))}
            </div>
            <nav className="paginacion-publica" aria-label="Paginación de resultados">
              <button type="button" className="boton-publico boton-publico--secundario" disabled={paginaActual <= 0} onClick={() => irAPagina(paginaActual - 1)}>
                Anterior
              </button>
              <span>Página {paginaActual + 1} de {Math.max(totalPaginas, 1)}</span>
              <button type="button" className="boton-publico boton-publico--secundario" disabled={paginaActual + 1 >= totalPaginas} onClick={() => irAPagina(paginaActual + 1)}>
                Siguiente
              </button>
            </nav>
          </>
        )}
      </div>
    </main>
  )
}

export default Busqueda
