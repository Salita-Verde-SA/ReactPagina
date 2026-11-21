import { TEXTOS } from '../utils/textos'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLocalidad } from '../context/LocalidadContext'
import { useEventos } from '../hooks/useEventos'
import EventoCard from '../components/EventoCard'
import EstadoConsulta from '../components/EstadoConsulta'
import { lugaresData, todosLosGeneros } from '../utils/catalogos'
import { filtrosDesdeParams, paramsDesdeFiltros } from '../utils/filtrosBusqueda'
import Boton from '../components/ui/Boton'
import BuscadorConHaz from '../components/ui/BuscadorConHaz'
import { useBusqueda } from '../context/BusquedaContext'
import Campo from '../components/ui/Campo'
import '../css/ui/pagina.css'
import '../css/paginas/busqueda.css'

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
  const { setBuscando } = useBusqueda()
  useEffect(() => {
    setBuscando(cargando)
    return () => setBuscando(false)
  }, [cargando, setBuscando])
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
    <div className="ui-pagina ui-busqueda">
      <h1>Buscar eventos</h1>

      {/* Campo grande solo en móvil: desde 768 px manda el buscador del header (design D12) */}
      <BuscadorConHaz
        etiqueta="Texto"
        placeholder="Evento, lugar, género…"
        valor={texto}
        onCambio={setTexto}
        onEnviar={(q) => aplicar({ q, precioMax: precio })}
        className="ui-busqueda__buscador"
      />

      <form className="ui-busqueda__filtros ui-panel" onSubmit={alEnviar} aria-label="Filtros de búsqueda">
        <Campo etiqueta="Tipo de lugar" as="select" value={filtros.tipoLugar ?? ''} onChange={cambia('tipoLugar')}>
          <option value="">Todos</option>
          {lugaresData.map((lugar) => (
            <option key={lugar.tipoLugar} value={lugar.tipoLugar}>{lugar.label}</option>
          ))}
        </Campo>
        <Campo etiqueta="Género" as="select" value={filtros.genero ?? ''} onChange={cambia('genero')}>
          <option value="">Todos</option>
          {generos.map((genero) => (
            <option key={genero.id} value={genero.id}>{genero.label}</option>
          ))}
        </Campo>
        <Campo etiqueta="Localidad" as="select" value={localidadElegida} onChange={cambia('localidad')}>
          <option value={TODAS_LAS_LOCALIDADES}>Todas</option>
          {localidades.map((loc) => (
            <option key={loc.id} value={loc.id}>{loc.nombre}</option>
          ))}
        </Campo>
        <Campo etiqueta="Desde" type="date" value={filtros.desde ?? ''} onChange={cambia('desde')} />
        <Campo etiqueta="Hasta" type="date" value={filtros.hasta ?? ''} onChange={cambia('hasta')} />
        <Campo
          etiqueta="Precio máximo"
          type="number"
          min="0"
          step="100"
          inputMode="numeric"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          placeholder="Sin límite"
        />
        <Campo etiqueta="Ordenar por" as="select" value={filtros.orden ?? ''} onChange={cambia('orden')}>
          {ORDENES.map((orden) => (
            <option key={orden.valor} value={orden.valor}>{orden.etiqueta}</option>
          ))}
        </Campo>
        <div className="ui-busqueda__acciones">
          <Boton type="submit" variante="primario">Buscar</Boton>
          <Boton variante="secundario" onClick={limpiar}>Limpiar filtros</Boton>
        </div>
      </form>

      <section aria-label="Resultados">
        {!cargando && !error && datos && datos.totalElementos > 0 && (
          <p className="ui-busqueda__resumen" aria-live="polite">
            {datos.totalElementos} {datos.totalElementos === 1 ? 'resultado' : 'resultados'}
          </p>
        )}
        <EstadoConsulta
          cargando={cargando}
          error={error}
          vacio={!cargando && !error && eventos.length === 0}
          mensajeVacio={TEXTOS.sinEventos.texto}
          onReintentar={reintentar}
        />
        {!cargando && !error && eventos.length > 0 && (
          <>
            <div className="ui-grilla-eventos">
              {eventos.map((evento) => (
                <EventoCard key={evento.id} evento={evento} />
              ))}
            </div>
            <nav className="ui-paginacion" aria-label="Paginación de resultados">
              <Boton disabled={paginaActual <= 0} onClick={() => irAPagina(paginaActual - 1)}>
                Anterior
              </Boton>
              <span>Página {paginaActual + 1} de {Math.max(totalPaginas, 1)}</span>
              <Boton disabled={paginaActual + 1 >= totalPaginas} onClick={() => irAPagina(paginaActual + 1)}>
                Siguiente
              </Boton>
            </nav>
          </>
        )}
      </section>
    </div>
  )
}

export default Busqueda
