import { TEXTOS } from '../utils/textos';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { senalDeFiltros, senalesService } from '../services/senalesService';
import { useLocalidad } from '../context/LocalidadContext';
import { useRailDerecho } from '../context/RailDerechoContext';
import { useAnchoMinimo } from '../hooks/useAnchoMinimo';
import { useChatbotScript } from '../hooks/useChatbotScript';
import { useEventos } from '../hooks/useEventos';
import { useRecomendaciones } from '../hooks/useRecomendaciones';
import { useSeccionesInicio } from '../hooks/useSeccionesInicio';
import { listarLugares } from '../services/lugaresService';
import { AsistenciaService } from '../services/asistenciaService';
import { textoDeError } from '../utils/textos';
import EventoCard from '../components/EventoCard';
import EstadoConsulta from '../components/EstadoConsulta';
import SelectorLocalidad from '../components/shell/SelectorLocalidad';
import Boton from '../components/ui/Boton';
import BarraFiltrosMovil from '../components/ui/BarraFiltrosMovil';
import BotonFiltrosFlotante from '../components/ui/BotonFiltrosFlotante';
import Carrusel from '../components/ui/Carrusel';
import CirculoLugar from '../components/ui/CirculoLugar';
import HojaFiltros, { TODAS_LAS_LOCALIDADES } from '../components/ui/HojaFiltros';
import Chip from '../components/ui/Chip';
import Esqueleto from '../components/ui/Esqueleto';
import SeccionInicio from '../components/ui/SeccionInicio';
import IconTile from '../components/ui/IconTile';
import Icono from '../components/ui/Icono';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import { lugaresData, subtiposPorLugar, tipoLugarDeId } from '../utils/catalogos';
import { nombreRangoActivo, rangoFinde, rangoHoy } from '../utils/fechasFiltro';
import { filtrosDesdeParams, paramsDesdeFiltros } from '../utils/filtrosBusqueda';
import { formatearFechaEvento } from '../utils/imagenes';
import { resolverPresentaciones } from '../utils/seccionesInicio';
import '../css/paginas/inicio.css';

const CLAVES_FILTRO = ['tipoLugar', 'genero', 'desde', 'hasta', 'precioMax', 'localidad'];

const PARAMS_RECOMENDACIONES = { page: 0, size: 10 };
const MENSAJE_SIN_RESULTADOS = TEXTOS.sinEventos.texto;
const MENSAJE_SIN_EVENTOS = 'Todavía no hay eventos próximos.';

/** Fecha local como `YYYY-MM-DD` (formato de los filtros `desde`/`hasta` de /buscar). */
function fechaIsoLocal(fecha) {
    const dd = String(fecha.getDate()).padStart(2, '0');
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${fecha.getFullYear()}-${mm}-${dd}`;
}

/** Lugares para la fila de círculos; si la consulta falla la sección simplemente no aparece. */
function useLugaresPopulares() {
    const [lugares, setLugares] = useState([]);
    useEffect(() => {
        let vigente = true;
        Promise.resolve()
            .then(() => listarLugares({ size: 12, orden: 'actividad' }))
            .then((pagina) => vigente && setLugares(pagina?.contenido ?? []))
            .catch(() => {});
        return () => {
            vigente = false;
        };
    }, []);
    return lugares;
}

/** Eventos próximos a los que van mis amigos (`GET /inicio/amigos-van`), por fecha y sin filtrar por localidad. Sin sesión no consulta nada. */
function useAmigosIran(activo) {
    const [estado, setEstado] = useState({ items: [], cargando: true, error: null });
    const [intento, setIntento] = useState(0);
    useEffect(() => {
        if (!activo) return undefined;
        const controlador = new AbortController();
        setEstado((previo) => ({ ...previo, cargando: true, error: null }));
        AsistenciaService.amigosVanInicio({ size: 10 }, { signal: controlador.signal })
            .then((pagina) => {
                if (!controlador.signal.aborted) setEstado({ items: pagina?.contenido ?? [], cargando: false, error: null });
            })
            .catch((error) => {
                if (controlador.signal.aborted || error?.name === 'AbortError') return;
                setEstado({ items: [], cargando: false, error: textoDeError(error, 'No pudimos cargar los planes de tus amigos.') });
            });
        return () => controlador.abort();
    }, [activo, intento]);
    const reintentar = useCallback(() => setIntento((n) => n + 1), []);
    return { ...estado, reintentar };
}

function IniciarPrincipal() {
    const { localidadActual, localidades, cambiarLocalidad } = useLocalidad();
    const { autenticado, usuario } = useAuth();
    const lugares = useLugaresPopulares();
    const rail = useRailDerecho();
    const anchoRail = useAnchoMinimo(1024);
    const enRail = Boolean(rail) && anchoRail;

    // --- FILTROS: viven en la URL (se conservan al recargar o compartir) ---
    const [params, setParams] = useSearchParams();
    const [eligiendoLocalidad, setEligiendoLocalidad] = useState(false);
    const [hojaAbierta, setHojaAbierta] = useState(false);

    const filtrosUrl = useMemo(() => {
        const f = filtrosDesdeParams(params);
        return Object.fromEntries(CLAVES_FILTRO.filter((k) => f[k] !== undefined).map((k) => [k, f[k]]));
    }, [params]);
    const actualizar = useCallback(
        (cambios) => {
            senalesService.registrar(senalDeFiltros(cambios));
            setParams(paramsDesdeFiltros({ ...filtrosUrl, ...cambios }), { replace: true });
        },
        [filtrosUrl, setParams]
    );

    // Tipo de lugar ('todos' o id de lugaresData) y género/subtipo ('todos' o id)
    const selectedLugar = lugaresData.find((l) => l.tipoLugar === filtrosUrl.tipoLugar)?.id ?? 'todos';
    const selectedSubtipo = filtrosUrl.genero ?? 'todos';

    const handleLugarSelect = (lugarId) => {
        // Tocar el tipo activo lo deselecciona (vuelve a "Todo")
        actualizar({ tipoLugar: selectedLugar === lugarId ? undefined : tipoLugarDeId(lugarId), genero: undefined });
    };
    const handleSubtipoSelect = (subtipoId) => {
        actualizar({ genero: selectedSubtipo === subtipoId ? undefined : subtipoId });
    };
    const alternarRango = (nombre) => {
        if (rangoActivo === nombre) actualizar({ desde: undefined, hasta: undefined });
        else actualizar(nombre === 'hoy' ? rangoHoy() : rangoFinde());
    };
    const rangoActivo = nombreRangoActivo(filtrosUrl);
    useChatbotScript();

    const generos = selectedLugar === 'todos' ? [] : subtiposPorLugar[selectedLugar] ?? [];

    // --- CONSULTAS AL SERVIDOR (D11) ---
    // Los filtros (tipo de lugar, género, fechas, precio y localidad) se envían al servidor.
    const filtrosServidor = useMemo(() => {
        const filtros = {};
        if (filtrosUrl.tipoLugar) filtros.tipoLugar = filtrosUrl.tipoLugar;
        if (filtrosUrl.genero) filtros.genero = filtrosUrl.genero;
        if (filtrosUrl.desde) filtros.desde = filtrosUrl.desde;
        if (filtrosUrl.hasta) filtros.hasta = filtrosUrl.hasta;
        if (filtrosUrl.precioMax) filtros.precioMax = filtrosUrl.precioMax;
        return filtros;
    }, [filtrosUrl]);
    const localidadElegida = filtrosUrl.localidad && filtrosUrl.localidad !== TODAS_LAS_LOCALIDADES ? filtrosUrl.localidad : undefined;
    const conLocalidad = localidadElegida ? { localidad: localidadElegida } : {};
    const hayFiltros = Object.keys(filtrosServidor).length > 0 || Boolean(filtrosUrl.localidad);
    const mensajeVacio = hayFiltros ? MENSAJE_SIN_RESULTADOS : MENSAJE_SIN_EVENTOS;

    // Destacados: lo más próximo, sin filtro de localidad (salvo que se elija una).
    const destacados = useEventos({ ...filtrosServidor, ...conLocalidad, orden: 'fecha', size: 10 });
    // Recomendados: con sesión salen de /api/recomendaciones (gustos, señales propias y amigos visibles).
    // Sin sesión, o si falla o viene vacío, son los próximos eventos de la localidad actual (o la elegida;
    // "Todas" no restringe).
    const localidadRecomendados = filtrosUrl.localidad === TODAS_LAS_LOCALIDADES ? {} : { localidad: localidadElegida ?? localidadActual.id };
    const recomendados = useEventos({ ...filtrosServidor, ...localidadRecomendados, orden: 'fecha', size: 10 });
    const recomendacionesServidor = useRecomendaciones(autenticado, PARAMS_RECOMENDACIONES);
    // Con filtros activos (tipo, género, fechas, precio, localidad) se respeta el filtro: listado del servidor de eventos.
    const conRecomendaciones = autenticado && !hayFiltros && recomendacionesServidor.items.length > 0;
    // Más likeados.
    const likeados = useEventos({ ...filtrosServidor, ...conLocalidad, orden: 'likes', size: 8 });

    // Amigos que van (datos reales; el servidor filtra por privacidad). Solo con sesión.
    const amigosIran = useAmigosIran(autenticado);
    const sinSeguidos = usuario?.cantidadSeguidos === 0;

    // Secciones por categoría (una sola llamada): solo si no hay más filtros que tipo de lugar y localidad.
    const soloTipoYLocalidad = !filtrosUrl.genero && !filtrosUrl.desde && !filtrosUrl.hasta && !filtrosUrl.precioMax;
    const categoria = useSeccionesInicio({ tipoLugar: filtrosUrl.tipoLugar, localidad: localidadElegida, activo: soloTipoYLocalidad });

    const itemsDe = (consulta) => consulta.datos?.contenido ?? [];
    const propsEstado = (consulta) => ({
        cargando: consulta.cargando,
        error: consulta.error,
        vacio: !consulta.cargando && !consulta.error && itemsDe(consulta).length === 0,
        mensajeVacio,
        onReintentar: consulta.reintentar,
    });

    const limpiarTipo = () => actualizar({ tipoLugar: undefined, genero: undefined });
    const limpiarFiltros = () => setParams(new URLSearchParams(), { replace: true });

    // La fecha se calcula en cada render para reflejar el día real.
    const hoy = new Date();
    const fechaHoy = formatearFechaEvento(hoy);
    const hoyIso = fechaIsoLocal(hoy);
    const enlaceHoy = `/buscar?${new URLSearchParams({ localidad: localidadActual.id, desde: hoyIso, hasta: hoyIso }).toString()}`;

    const filtros = (
        <>
            {enRail && (
                <div className="ui-rail__cabecera">
                    <h2 className="ui-rail__titulo">Filtros</h2>
                    <div className="ui-rail__rapidos" role="group" aria-label="Fecha">
                        <Chip etiqueta="Hoy" activo={rangoActivo === 'hoy'} onClick={() => alternarRango('hoy')} />
                        <Chip etiqueta="Este finde" activo={rangoActivo === 'finde'} onClick={() => alternarRango('finde')} />
                    </div>
                </div>
            )}
            <div className="ui-filtros__tipos" role="group" aria-label="Filtrar por tipo de lugar">
                <IconTile icono="todo" etiqueta="Todo" activo={selectedLugar === 'todos'} onClick={limpiarTipo} />
                {lugaresData.map((item) => (
                    <IconTile
                        key={item.id}
                        icono={item.tipoLugar}
                        etiqueta={item.label}
                        activo={selectedLugar === item.id}
                        onClick={() => handleLugarSelect(item.id)}
                    />
                ))}
            </div>
            {generos.length > 0 && (
                <div className="ui-filtros__generos" role="group" aria-label="Filtrar por género">
                    {generos.map((genero) => (
                        <Chip
                            key={genero.id}
                            etiqueta={genero.label}
                            activo={selectedSubtipo === genero.id}
                            onClick={() => handleSubtipoSelect(genero.id)}
                        />
                    ))}
                </div>
            )}
        </>
    );

    // --- Secciones de la página: fijas (Destacados, Recomendados, amigos, más likeados) e intercaladas de categoría ---
    const nodoDestacados = (
        <section className="ui-seccion">
                <SeccionCabecera titulo="Destacados" subtitulo="Lo que más se está moviendo esta semana" to="/buscar" />
                <EstadoConsulta {...propsEstado(destacados)}>
                    {hayFiltros && (
                        <Boton variante="secundario" onClick={limpiarFiltros}>Limpiar filtros</Boton>
                    )}
                </EstadoConsulta>
                {itemsDe(destacados).length > 0 && (
                    <div className="ui-bloques">
                        {itemsDe(destacados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} conSesion={autenticado} />
                        ))}
                    </div>
                )}
            </section>
    );
    const nodoRecomendados = (
            <Carrusel titulo="Recomendados" subtitulo="Tus eventos favoritos juntos para que puedas disfrutarlos" to={`/buscar?localidad=${encodeURIComponent(localidadActual.id)}`}>
                {conRecomendaciones ? (
                    recomendacionesServidor.items.map(({ publicacion, motivos }) => (
                        <EventoCard key={publicacion.id} evento={publicacion} variante="horizontal" motivos={motivos} conSesion={autenticado} recomendado />
                    ))
                ) : (
                    <>
                        <EstadoConsulta {...propsEstado(recomendados)} cargando={recomendados.cargando || recomendacionesServidor.cargando} />
                        {itemsDe(recomendados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} variante="horizontal" conSesion={autenticado} />
                        ))}
                    </>
                )}
            </Carrusel>
    );
    const nodoAmigos = (
                <Carrusel titulo="Algunos de tus amigos irán" subtitulo="Ir con amigos lo hace más inolvidable">
                    <EstadoConsulta
                        cargando={amigosIran.cargando}
                        error={amigosIran.error}
                        onReintentar={amigosIran.reintentar}
                        textoCarga="Cargando…"
                    />
                    {amigosIran.items.map(({ publicacion, amigos, cantidad }) => (
                        <EventoCard key={publicacion.id} evento={publicacion} variante="horizontal" amigos={amigos} cantidadAmigos={cantidad} />
                    ))}
                    {!amigosIran.cargando && !amigosIran.error && amigosIran.items.length === 0 && (
                        sinSeguidos ? (
                            <div className="estado-consulta">
                                <p>{TEXTOS.sinAmigos.texto}</p>
                                <Boton to="/amigos" variante="secundario">{TEXTOS.sinAmigos.accion}</Boton>
                            </div>
                        ) : (
                            <p className="estado-consulta">Cuando tus amigos marquen a dónde van, lo vas a ver acá.</p>
                        )
                    )}
                </Carrusel>
    );
    const nodoLikeados = (
            <section className="ui-seccion">
                <SeccionCabecera titulo="Los más likeados" subtitulo="Los eventos que más les gustan a todos" to="/buscar?orden=likes" />
                <EstadoConsulta {...propsEstado(likeados)} />
                {itemsDe(likeados).length > 0 && (
                    <div className="ui-bloques">
                        {itemsDe(likeados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} conSesion={autenticado} />
                        ))}
                    </div>
                )}
            </section>
    );
    const deCategoria = categoria.secciones.map((seccion) => ({
        clave: seccion.id,
        presentacion: seccion.presentacion,
        seccion,
    }));
    const secuenciaBase = [
        { clave: 'destacados', presentacion: 'BLOQUES', fija: true, nodo: nodoDestacados },
        ...(deCategoria[0] ? [deCategoria[0]] : []),
        { clave: 'recomendados', presentacion: 'CARRUSEL', fija: true, nodo: nodoRecomendados },
        ...(deCategoria[1] ? [deCategoria[1]] : []),
        ...(autenticado ? [{ clave: 'amigos', presentacion: 'CARRUSEL', fija: true, nodo: nodoAmigos }] : []),
        ...deCategoria.slice(2),
        { clave: 'likeados', presentacion: 'BLOQUES', fija: true, nodo: nodoLikeados },
    ];
    const secuencia = resolverPresentaciones(secuenciaBase).map((item) =>
        item.seccion
            ? { ...item, nodo: <SeccionInicio key={item.clave} seccion={item.seccion} presentacion={item.presentacion} /> }
            : { ...item, nodo: <Fragment key={item.clave}>{item.nodo}</Fragment> }
    );
    if (categoria.cargando && soloTipoYLocalidad) {
        secuencia.splice(1, 0, { clave: 'cargando-secciones', nodo: <Esqueleto key="cargando-secciones" variante="tarjeta" etiqueta="Cargando secciones…" /> });
    }

    return (
        <>
            {enRail ? (
                createPortal(filtros, rail)
            ) : !anchoRail ? (
                <>
                    <BarraFiltrosMovil
                        filtros={filtrosUrl}
                        abierta={hojaAbierta}
                        onAbrir={() => setHojaAbierta(true)}
                        onCambiar={actualizar}
                        rangoActivo={rangoActivo}
                        onRango={alternarRango}
                        selectedLugar={selectedLugar}
                        onLugar={handleLugarSelect}
                    />
                    {/* Celular y tablet (< 1024 px): solo el botón flotante (la fila de chips queda oculta por CSS) */}
                    <BotonFiltrosFlotante
                        filtros={filtrosUrl}
                        abierta={hojaAbierta}
                        onAbrir={() => setHojaAbierta(true)}
                    />
                    <HojaFiltros
                        abierta={hojaAbierta}
                        inicial={filtrosUrl}
                        localidades={localidades}
                        onAplicar={(f) => setParams(paramsDesdeFiltros(f), { replace: true })}
                        onCerrar={() => setHojaAbierta(false)}
                    />
                </>
            ) : (
                <div className="ui-filtros">{filtros}</div>
            )}

            <section className="ui-banner" aria-label="Esta noche">
                <img src="/img/img-eventos/fiesta.jpg" alt="" />
                <div className="ui-banner__chapa ui-vidrio-foto">
                    <div>
                        <h1>
                            Esta noche en{' '}
                            <button
                                type="button"
                                className="ui-banner__localidad"
                                aria-label={`Cambiar localidad (${localidadActual.nombre})`}
                                aria-expanded={eligiendoLocalidad}
                                onClick={() => setEligiendoLocalidad((v) => !v)}
                            >
                                {localidadActual.nombre}
                            </button>
                        </h1>
                        <p>{fechaHoy}</p>
                        {eligiendoLocalidad && (
                            <SelectorLocalidad
                                value={localidadActual.id}
                                localidades={localidades}
                                abrirAlMontar
                                onCerrar={() => setEligiendoLocalidad(false)}
                                onChange={(id) => cambiarLocalidad(id)}
                            />
                        )}
                    </div>
                    <Link to={enlaceHoy} className="ui-circular ui-circular--primario" aria-label="Ver eventos de esta noche">
                        <Icono nombre="salir" tamanio={28} />
                    </Link>
                </div>
            </section>

            {secuencia.map((item) => item.nodo)}
            {lugares.length > 0 && !filtrosUrl.tipoLugar && (
                <Carrusel titulo="Lugares populares" subtitulo="Los lugares que más se eligen en tu zona" className="ui-lugares">
                    {lugares.map((lugar) => (
                        <CirculoLugar
                            key={lugar.id}
                            lugar={lugar}
                            etiquetaTipo={lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label}
                        />
                    ))}
                </Carrusel>
            )}
        </>
    );
}

export default IniciarPrincipal;
