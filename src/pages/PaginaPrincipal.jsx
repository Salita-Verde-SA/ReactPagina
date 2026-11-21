import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLocalidad } from '../context/LocalidadContext';
import { useRailDerecho } from '../context/RailDerechoContext';
import { useAnchoMinimo } from '../hooks/useAnchoMinimo';
import { useChatbotScript } from '../hooks/useChatbotScript';
import { useEventos } from '../hooks/useEventos';
import { listarLugares } from '../services/lugaresService';
import EventoCard from '../components/EventoCard';
import EstadoConsulta from '../components/EstadoConsulta';
import SelectorLocalidad from '../components/shell/SelectorLocalidad';
import Boton from '../components/ui/Boton';
import Chip from '../components/ui/Chip';
import IconTile from '../components/ui/IconTile';
import Icono from '../components/ui/Icono';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import { lugaresData, subtiposPorLugar, tipoLugarDeId } from '../utils/catalogos';
import { formatearFechaEvento, urlImagen } from '../utils/imagenes';
import '../css/paginas/inicio.css';

const MENSAJE_SIN_RESULTADOS = 'No hay eventos para los filtros seleccionados.';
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
            .then(() => listarLugares({ size: 12 }))
            .then((pagina) => vigente && setLugares(pagina?.contenido ?? []))
            .catch(() => {});
        return () => {
            vigente = false;
        };
    }, []);
    return lugares;
}

function IniciarPrincipal() {
    const { localidadActual, localidades, cambiarLocalidad } = useLocalidad();
    const { autenticado } = useAuth();
    const lugares = useLugaresPopulares();
    const rail = useRailDerecho();
    const anchoRail = useAnchoMinimo(1280);
    const enRail = Boolean(rail) && anchoRail;

    // --- FILTROS: tipo de lugar ('todos' o id de lugaresData) y género/subtipo ('todos' o id) ---
    const [selectedLugar, setSelectedLugar] = useState('todos');
    const [selectedSubtipo, setSelectedSubtipo] = useState('todos');
    const [eligiendoLocalidad, setEligiendoLocalidad] = useState(false);

    const handleLugarSelect = (lugarId) => {
        // Tocar el tipo activo lo deselecciona (vuelve a "Todo")
        setSelectedLugar(selectedLugar === lugarId ? 'todos' : lugarId);
        setSelectedSubtipo('todos');
    };
    const handleSubtipoSelect = (subtipoId) => {
        setSelectedSubtipo(selectedSubtipo === subtipoId ? 'todos' : subtipoId);
    };
    useChatbotScript();

    const generos = selectedLugar === 'todos' ? [] : subtiposPorLugar[selectedLugar] ?? [];

    // --- CONSULTAS AL SERVIDOR (D11) ---
    // Los filtros de la barra (tipo de lugar y género/subtipo) se envían al servidor.
    const filtrosServidor = useMemo(() => {
        const filtros = {};
        const tipoLugar = tipoLugarDeId(selectedLugar);
        if (tipoLugar) filtros.tipoLugar = tipoLugar;
        if (selectedSubtipo !== 'todos') filtros.genero = selectedSubtipo;
        return filtros;
    }, [selectedLugar, selectedSubtipo]);
    const hayFiltros = Object.keys(filtrosServidor).length > 0;
    const mensajeVacio = hayFiltros ? MENSAJE_SIN_RESULTADOS : MENSAJE_SIN_EVENTOS;

    // Destacados: lo más próximo, sin filtro de localidad.
    const destacados = useEventos({ ...filtrosServidor, orden: 'fecha', size: 10 });
    // Recomendados: próximos de la localidad actual.
    // PLACEHOLDER (Fase 7): hasta tener el motor de recomendaciones por gustos/historial,
    // "Recomendados" son simplemente los próximos eventos de la localidad actual.
    const recomendados = useEventos({ ...filtrosServidor, localidad: localidadActual.id, orden: 'fecha', size: 10 });
    // Más likeados.
    const likeados = useEventos({ ...filtrosServidor, orden: 'likes', size: 8 });

    const itemsDe = (consulta) => consulta.datos?.contenido ?? [];
    const propsEstado = (consulta) => ({
        cargando: consulta.cargando,
        error: consulta.error,
        vacio: !consulta.cargando && !consulta.error && itemsDe(consulta).length === 0,
        mensajeVacio,
        onReintentar: consulta.reintentar,
    });

    const limpiarFiltros = () => {
        setSelectedLugar('todos');
        setSelectedSubtipo('todos');
    };

    // La fecha se calcula en cada render para reflejar el día real.
    const hoy = new Date();
    const fechaHoy = formatearFechaEvento(hoy);
    const hoyIso = fechaIsoLocal(hoy);
    const enlaceHoy = `/buscar?${new URLSearchParams({ localidad: localidadActual.id, desde: hoyIso, hasta: hoyIso }).toString()}`;

    const filtros = (
        <>
            {enRail && <h2 className="ui-rail__titulo">Filtros</h2>}
            <div className="ui-filtros__tipos" role="group" aria-label="Filtrar por tipo de lugar">
                <IconTile icono="todo" etiqueta="Todo" activo={selectedLugar === 'todos'} onClick={limpiarFiltros} />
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

    return (
        <>
            {enRail ? createPortal(filtros, rail) : <div className="ui-filtros">{filtros}</div>}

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
                                onChange={(e) => {
                                    cambiarLocalidad(e.target.value);
                                    setEligiendoLocalidad(false);
                                }}
                            />
                        )}
                    </div>
                    <Link to={enlaceHoy} className="ui-circular ui-circular--primario" aria-label="Ver eventos de esta noche">
                        <Icono nombre="play" />
                    </Link>
                </div>
            </section>

            <section className="ui-seccion">
                <SeccionCabecera titulo="Destacados" to="/buscar" />
                <EstadoConsulta {...propsEstado(destacados)}>
                    {hayFiltros && (
                        <Boton variante="secundario" onClick={limpiarFiltros}>Limpiar filtros</Boton>
                    )}
                </EstadoConsulta>
                {itemsDe(destacados).length > 0 && (
                    <div className="ui-bloques">
                        {itemsDe(destacados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} />
                        ))}
                    </div>
                )}
            </section>

            <section className="ui-seccion">
                <SeccionCabecera titulo="Recomendados" to={`/buscar?localidad=${encodeURIComponent(localidadActual.id)}`} />
                <EstadoConsulta {...propsEstado(recomendados)} />
                {itemsDe(recomendados).length > 0 && (
                    <div className="ui-carrusel">
                        {itemsDe(recomendados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} variante="horizontal" />
                        ))}
                    </div>
                )}
            </section>

            {/* Sin datos de asistencia hasta la Fase 6: solo estado vacío honesto */}
            {autenticado && (
                <section className="ui-seccion">
                    <SeccionCabecera titulo="Algunos de tus amigos irán" />
                    <div className="ui-carrusel">
                        <p className="estado-consulta">
                            Cuando tus amigos confirmen que van a un evento, lo vas a ver acá.
                        </p>
                    </div>
                </section>
            )}

            <section className="ui-seccion">
                <SeccionCabecera titulo="Los más likeados" to="/buscar?orden=likes" />
                <EstadoConsulta {...propsEstado(likeados)} />
                {itemsDe(likeados).length > 0 && (
                    <div className="ui-bloques">
                        {itemsDe(likeados).map((evento) => (
                            <EventoCard key={evento.id} evento={evento} />
                        ))}
                    </div>
                )}
            </section>

            {lugares.length > 0 && (
                <section className="ui-seccion">
                    <SeccionCabecera titulo="Lugares populares" />
                    <div className="ui-carrusel ui-lugares">
                        {lugares.map((lugar) => {
                            const logo = urlImagen(lugar.logo);
                            const tipo = lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label;
                            return (
                                <Link key={lugar.id} to={`/lugar/${lugar.id}`} className="ui-lugar">
                                    <span className="ui-lugar__foto">{logo && <img src={logo} alt="" />}</span>
                                    <h3>{lugar.nombre}</h3>
                                    {tipo && <p>{tipo}</p>}
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}
        </>
    );
}

export default IniciarPrincipal;
