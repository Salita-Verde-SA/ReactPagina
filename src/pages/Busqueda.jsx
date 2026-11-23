import { TEXTOS } from '../utils/textos'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLocalidad } from '../context/LocalidadContext'
import { useEventos } from '../hooks/useEventos'
import { useBusquedaUniversal } from '../hooks/useBusquedaUniversal'
import { usePaginada } from '../hooks/usePaginada'
import { listarLugares } from '../services/lugaresService'
import { UserService } from '../services/UserService'
import EventoCard from '../components/EventoCard'
import EstadoConsulta from '../components/EstadoConsulta'
import TarjetaUsuario from '../components/social/TarjetaUsuario'
import { chipsDeFiltros } from '../utils/chipsFiltros'
import { contarFiltrosActivos } from '../utils/fechasFiltro'
import { filtrosDesdeParams, paramsDesdeFiltros } from '../utils/filtrosBusqueda'
import { armarOpciones, etiquetaResultado } from '../utils/opcionesBusqueda'
import Boton from '../components/ui/Boton'
import BuscadorConHaz from '../components/ui/BuscadorConHaz'
import ContenidoResultado from '../components/ui/ContenidoResultado'
import EstadoVacio from '../components/ui/EstadoVacio'
import HojaFiltros from '../components/ui/HojaFiltros'
import Icono from '../components/ui/Icono'
import Segmentado from '../components/ui/Segmentado'
import { useBusqueda } from '../context/BusquedaContext'
import { senalDeBusqueda, senalDeFiltros, senalesService } from '../services/senalesService'
import '../css/ui/pagina.css'
import '../css/paginas/busqueda.css'

const TAMANIO_PAGINA = 12
const TODAS_LAS_LOCALIDADES = 'TODAS'
const TIPOS = ['todo', 'eventos', 'lugares', 'personas']
const PESTANAS = [
  { valor: 'todo', etiqueta: 'Todo' },
  { valor: 'eventos', etiqueta: 'Eventos' },
  { valor: 'lugares', etiqueta: 'Lugares' },
  { valor: 'personas', etiqueta: 'Personas' },
]

const ORDENES = [
  { valor: '', etiqueta: 'Más próximos' },
  { valor: 'recientes', etiqueta: 'Recién publicados' },
  { valor: 'likes', etiqueta: 'Más likeados' },
  { valor: 'relevancia', etiqueta: 'Relevancia' },
]

/**
 * Orden compacto: botón con el criterio actual que abre un menú de vidrio (mismo lenguaje que el selector de
 * localidad). Es un ajuste de la lista, no un filtro: no cuenta en el contador de "Filtros".
 */
function OrdenCompacto({ valor, onCambio }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef(null)
  const actual = ORDENES.find((o) => o.valor === valor) ?? ORDENES[0]

  useEffect(() => {
    if (!abierto) return undefined
    const fuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false)
    const tecla = (e) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])

  return (
    <div className="ui-orden" ref={raiz}>
      <button
        type="button"
        className="ui-orden__boton"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={`Ordenar por: ${actual.etiqueta}`}
        onClick={() => setAbierto((v) => !v)}
      >
        <span>{actual.etiqueta}</span>
        <Icono nombre="chevron" />
      </button>
      {abierto && (
        <div role="menu" aria-label="Ordenar por" className="ui-orden__menu ui-vidrio-menu">
          {ORDENES.map((orden) => (
            <button
              key={orden.valor}
              type="button"
              role="menuitemradio"
              aria-checked={orden.valor === actual.valor}
              className={`ui-orden__opcion${orden.valor === actual.valor ? ' is-seleccionada' : ''}`}
              onClick={() => {
                setAbierto(false)
                onCambio(orden.valor)
              }}
            >
              <span>{orden.etiqueta}</span>
              {orden.valor === actual.valor && <Icono nombre="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function VistaEventos({ filtros, consulta, chips, onQuitar, onLimpiar, onOrden, onPagina, conSesion }) {
  const { datos, cargando, error, reintentar } = useEventos(consulta)
  const { setBuscando } = useBusqueda()
  useEffect(() => {
    setBuscando(cargando)
    return () => setBuscando(false)
  }, [cargando, setBuscando])
  const eventos = datos?.contenido ?? []
  const paginaActual = filtros.page ?? 0
  const totalPaginas = datos?.totalPaginas ?? 0

  return (
    <>
      {chips.length > 0 && (
        <div className="ui-busqueda__chips" role="group" aria-label="Filtros activos">
          {chips.map((chip) => (
            <button
              key={chip.clave}
              type="button"
              className="ui-chip-filtro"
              aria-label={`Quitar filtro ${chip.etiqueta}`}
              onClick={() => onQuitar(chip)}
            >
              {chip.etiqueta}
              <Icono nombre="cerrar" tamanio={14} />
            </button>
          ))}
          <Boton variante="fantasma" onClick={onLimpiar}>Limpiar</Boton>
        </div>
      )}
      <section aria-label="Resultados">
        <div className="ui-busqueda__encabezado">
          {!cargando && !error && datos && datos.totalElementos > 0 ? (
            <p className="ui-busqueda__resumen" aria-live="polite">
              {datos.totalElementos} {datos.totalElementos === 1 ? 'resultado' : 'resultados'}
            </p>
          ) : (
            <span />
          )}
          <OrdenCompacto valor={filtros.orden ?? ''} onCambio={onOrden} />
        </div>
        <EstadoConsulta
          cargando={cargando}
          error={error}
          vacio={!cargando && !error && eventos.length === 0}
          mensajeVacio={TEXTOS.sinEventos.texto}
          onReintentar={reintentar}
        >
          {chips.length > 0 && <Boton variante="secundario" onClick={onLimpiar}>{TEXTOS.sinEventos.accion}</Boton>}
        </EstadoConsulta>
        {!cargando && !error && eventos.length > 0 && (
          <>
            <div className="ui-grilla-eventos">
              {eventos.map((evento) => (
                <EventoCard key={evento.id} evento={evento} conSesion={conSesion} conOpciones={false} />
              ))}
            </div>
            <nav className="ui-paginacion" aria-label="Paginación de resultados">
              <Boton disabled={paginaActual <= 0} onClick={() => onPagina(paginaActual - 1)}>
                Anterior
              </Boton>
              <span>Página {paginaActual + 1} de {Math.max(totalPaginas, 1)}</span>
              <Boton disabled={paginaActual + 1 >= totalPaginas} onClick={() => onPagina(paginaActual + 1)}>
                Siguiente
              </Boton>
            </nav>
          </>
        )}
      </section>
    </>
  )
}

function FilaResultado({ tipo, item, destino }) {
  return (
    <Link to={destino} className="ui-universal__fila" aria-label={etiquetaResultado(tipo, item)}>
      <ContenidoResultado tipo={tipo} item={item} />
    </Link>
  )
}

/** Hasta 5 de cada tipo (`GET /api/buscar`), con "Ver todos" que cambia de pestaña. */
function VistaTodo({ q, onVerTodos }) {
  const { resultados, cargando, error, reintentar } = useBusquedaUniversal(q, { retardoMs: 0 })
  const { grupos } = useMemo(() => armarOpciones(resultados), [resultados])
  const { setBuscando } = useBusqueda()
  useEffect(() => {
    setBuscando(cargando)
    return () => setBuscando(false)
  }, [cargando, setBuscando])

  return (
    <section aria-label="Resultados">
      <EstadoConsulta
        cargando={cargando && !resultados}
        error={error}
        vacio={!!resultados && grupos.length === 0}
        mensajeVacio={`No encontramos nada con “${q}”.`}
        onReintentar={reintentar}
        textoCarga="Buscando…"
      />
      {grupos.map((grupo) => (
        <div key={grupo.tipo} className="ui-busqueda__seccion">
          <div className="ui-busqueda__seccion-cabecera">
            <h2>{grupo.titulo}</h2>
            <Boton
              variante="fantasma"
              aria-label={`Ver todos los resultados de ${grupo.titulo.toLowerCase()}`}
              onClick={() => onVerTodos(grupo.clave)}
            >
              Ver todos
            </Boton>
          </div>
          {grupo.items.map(({ tipo, item, destino }) => (
            <FilaResultado key={`${tipo}-${item.id}`} tipo={tipo} item={item} destino={destino} />
          ))}
        </div>
      ))}
    </section>
  )
}

const aDtoLugar = (lugar) => ({
  id: lugar.id,
  nombre: lugar.nombre,
  tipo: lugar.tipo,
  localidad: lugar.localidad,
  foto: lugar.fotos?.[0] ?? lugar.logo,
})

function VistaLugares({ q }) {
  const cargar = useCallback((pagina) => listarLugares({ q, page: pagina, size: TAMANIO_PAGINA }), [q])
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(cargar, q)
  return (
    <section aria-label="Resultados">
      <EstadoConsulta
        cargando={cargando}
        error={error ? error.message : null}
        vacio={!cargando && !error && items.length === 0}
        mensajeVacio={`No encontramos nada con “${q}”.`}
        onReintentar={reintentar}
        textoCarga="Buscando lugares…"
      />
      <div className="ui-busqueda__seccion">
        {items.map((lugar) => (
          <FilaResultado key={lugar.id} tipo="lugar" item={aDtoLugar(lugar)} destino={`/lugar/${lugar.id}`} />
        ))}
      </div>
      {hayMas && <Boton onClick={verMas} aria-busy={cargandoMas || undefined}>Ver más</Boton>}
    </section>
  )
}

function VistaPersonas({ q }) {
  const cargar = useCallback((pagina) => UserService.buscar(q, pagina), [q])
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(cargar, q)
  return (
    <section aria-label="Resultados">
      <EstadoConsulta
        cargando={cargando}
        error={error ? error.message : null}
        vacio={!cargando && !error && items.length === 0}
        mensajeVacio={`No encontramos nada con “${q}”.`}
        onReintentar={reintentar}
        textoCarga="Buscando personas…"
      />
      <div className="ui-busqueda__seccion">
        {items.map((usuario) => (
          <TarjetaUsuario key={usuario.id} usuario={usuario} className="ui-busqueda__persona" />
        ))}
      </div>
      {hayMas && <Boton onClick={verMas} aria-busy={cargandoMas || undefined}>Ver más</Boton>}
    </section>
  )
}

/**
 * Página de resultados. Los filtros (solo de eventos) viven en la URL (`useSearchParams`), se editan en la
 * `HojaFiltros` que abre el botón "Filtros" y se muestran como chips removibles; `tipo` elige la pestaña.
 */
function Busqueda() {
  const [params, setParams] = useSearchParams()
  const { autenticado } = useAuth()
  const { localidadActual, localidades } = useLocalidad()
  const filtros = filtrosDesdeParams(params)
  const tipoParam = params.get('tipo')
  const tipo = TIPOS.includes(tipoParam) ? tipoParam : 'todo'
  const q = filtros.q ?? ''
  const buscable = q.length >= 2
  // Sin texto, "Todo" es el listado de eventos con filtros (así llegan los accesos del inicio).
  const vistaEventos = tipo === 'eventos' || (tipo === 'todo' && !buscable)

  // Señal de búsqueda: una vez por texto confirmado, solo en las pestañas de eventos y todo. Un texto que llega
  // estando en "personas" (puede ser el nombre de alguien) queda marcado como ya visto y nunca se envía.
  const ultimaBusqueda = useRef(null)
  useEffect(() => {
    if (q === ultimaBusqueda.current) return
    ultimaBusqueda.current = q
    if (tipo === 'personas') return
    senalesService.registrar(senalDeBusqueda(q))
  }, [q, tipo])

  const [hojaAbierta, setHojaAbierta] = useState(false)
  const [texto, setTexto] = useState(q)
  useEffect(() => setTexto(params.get('q') ?? ''), [params])

  const escribir = useCallback(
    (nuevos, nuevoTipo = tipo) => {
      const siguiente = paramsDesdeFiltros(nuevos)
      if (nuevoTipo !== 'todo' || params.has('tipo')) siguiente.set('tipo', nuevoTipo)
      setParams(siguiente)
    },
    [params, setParams, tipo]
  )
  const aplicar = (cambios) => escribir({ ...filtros, ...cambios, page: undefined })

  const localidadElegida = filtros.localidad ?? localidadActual.id
  const consulta = { ...filtros, size: TAMANIO_PAGINA }
  if (localidadElegida === TODAS_LAS_LOCALIDADES) delete consulta.localidad
  else consulta.localidad = localidadElegida

  const chips = chipsDeFiltros(filtros, localidades)
  const activos = contarFiltrosActivos(filtros)
  const filtrosHoja = {
    tipoLugar: filtros.tipoLugar,
    genero: filtros.genero,
    desde: filtros.desde,
    hasta: filtros.hasta,
    precioMax: filtros.precioMax,
    localidad: filtros.localidad,
  }

  const quitar = (chip) => aplicar(Object.fromEntries(chip.quitar.map((clave) => [clave, undefined])))
  const limpiar = () => escribir({ q: filtros.q, orden: filtros.orden })
  const irAPagina = (pagina) => escribir({ ...filtros, page: pagina })
  const cambiarPestana = (nuevo) => escribir({ ...filtros, page: undefined }, nuevo)

  const mensajeCorto = (que) => `Escribí al menos 2 letras para buscar ${que}.`

  let vista
  if (vistaEventos) {
    vista = (
      <VistaEventos
        filtros={filtros}
        consulta={consulta}
        chips={chips}
        onQuitar={quitar}
        onLimpiar={limpiar}
        onOrden={(orden) => aplicar({ orden })}
        onPagina={irAPagina}
        conSesion={autenticado}
      />
    )
  } else if (tipo === 'todo') {
    vista = <VistaTodo q={q} onVerTodos={(clave) => cambiarPestana(clave)} />
  } else if (!buscable) {
    vista = (
      <EstadoVacio
        icono="buscar"
        texto={mensajeCorto(tipo === 'lugares' ? 'lugares' : 'personas')}
      />
    )
  } else if (tipo === 'lugares') {
    vista = <VistaLugares q={q} />
  } else if (!autenticado) {
    vista = (
      <EstadoVacio
        icono="usuario"
        texto="Iniciá sesión para buscar personas."
        accion={{ texto: 'Iniciar sesión', to: `/login?redirect=${encodeURIComponent(`/buscar?${params.toString()}`)}` }}
      />
    )
  } else {
    vista = <VistaPersonas q={q} />
  }

  return (
    <div className="ui-pagina ui-busqueda">
      <h1>Buscar</h1>

      <div className="ui-busqueda__barra">
        {/* Campo grande solo en móvil: desde 768 px manda el buscador del header (design D12) */}
        <BuscadorConHaz
          etiqueta="Texto"
          placeholder="Evento, lugar, persona…"
          valor={texto}
          onCambio={setTexto}
          onEnviar={(valor) => aplicar({ q: valor })}
          className="ui-busqueda__buscador"
        />
        {vistaEventos && (
          <button
            type="button"
            className="ui-chip-cat ui-chip-cat--filtros ui-busqueda__filtros-boton"
            aria-haspopup="dialog"
            aria-expanded={hojaAbierta}
            aria-label={activos > 0 ? `Filtros, ${activos} ${activos === 1 ? 'activo' : 'activos'}` : 'Filtros'}
            onClick={() => setHojaAbierta(true)}
          >
            <Icono nombre="filtros" />
            Filtros
            {activos > 0 && (
              <span className="ui-chip-cat__contador" aria-hidden="true">
                {activos}
              </span>
            )}
          </button>
        )}
      </div>

      <Segmentado etiqueta="Tipo de resultado" opciones={PESTANAS} valor={tipo} onCambio={cambiarPestana} className="ui-busqueda__pestanas" />

      {vista}

      <HojaFiltros
        abierta={hojaAbierta}
        inicial={filtrosHoja}
        localidades={localidades}
        onAplicar={(f) => {
          senalesService.registrar(senalDeFiltros(f))
          escribir({ q: filtros.q, orden: filtros.orden, ...f })
        }}
        onCerrar={() => setHojaAbierta(false)}
      />
    </div>
  )
}

export default Busqueda
