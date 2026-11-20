import { useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLocalidad } from '../context/LocalidadContext';
import { useChatbotScript } from '../hooks/useChatbotScript';
import { useEventos } from '../hooks/useEventos';
import EventoCard from '../components/EventoCard';
import EstadoConsulta from '../components/EstadoConsulta';
import { generosData, lugaresData, subtiposPorLugar, tipoLugarDeId } from '../utils/catalogos';
import { formatearFechaEvento } from '../utils/imagenes';
import '../css/Iniciar2-0.css'; // Mantenemos el CSS

const MENSAJE_SIN_RESULTADOS = 'No hay eventos para los filtros seleccionados.';
const MENSAJE_SIN_EVENTOS = 'Todavía no hay eventos próximos.';

// --- Componente Principal de la Página ---

function IniciarPrincipal() {
    const { localidadActual } = useLocalidad();
    const { autenticado } = useAuth();

    // --- ESTADOS PARA FILTROS ---
    const [selectedLugar, setSelectedLugar] = useState('todos'); // ID del lugar seleccionado ('todos', 'bares', 'boliches', etc.)
    const [selectedSubtipo, setSelectedSubtipo] = useState('todos'); // ID del subtipo seleccionado ('todos', 'techno', 'cerveceria', etc.)
    const [leftSidebarTitle, setLeftSidebarTitle] = useState('Géneros'); // Título dinámico para barra izquierda
    const [leftSidebarData, setLeftSidebarData] = useState(generosData); // Datos dinámicos para barra izquierda

    // --- ESTADOS PARA ACORDEÓN (sin cambios) ---
    const [openAccordion, setOpenAccordion] = useState(null);
    const generosPanelRef = useRef(null);
    const tiposPanelRef = useRef(null);
    const toggleAccordion = (panel) => setOpenAccordion(openAccordion === panel ? null : panel);
    const getPanelStyle = (panelName, ref) => ({
        maxHeight: openAccordion === panelName ? (ref.current?.scrollHeight + 'px') : '0px'
    });
    // --- Fin Acordeón ---

    // --- MANEJADORES DE SELECCIÓN ---
    const handleLugarSelect = (lugarId, lugarLabel) => {
        // Si se hace clic en el mismo lugar, se deselecciona (vuelve a 'todos')
        const newLugarId = selectedLugar === lugarId ? 'todos' : lugarId;
        setSelectedLugar(newLugarId);
        setSelectedSubtipo('todos'); // Resetear subtipo al cambiar de lugar

        // Actualizar datos y título de la barra izquierda
        setLeftSidebarData(subtiposPorLugar[newLugarId] || subtiposPorLugar['todos']);
        setLeftSidebarTitle(newLugarId === 'todos' ? 'Géneros' : lugarLabel); // Cambia el título

        // Cerrar acordeones si están abiertos
        setOpenAccordion(null);
    };

    const handleSubtipoSelect = (subtipoId) => {
        // Si se hace clic en el mismo subtipo, se deselecciona (vuelve a 'todos')
        const newSubtipoId = selectedSubtipo === subtipoId ? 'todos' : subtipoId;
        setSelectedSubtipo(newSubtipoId);
        // Cerrar acordeones si están abiertos
        setOpenAccordion(null);
    };
    useChatbotScript();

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

    const limpiarFiltros = () => handleLugarSelect('todos', 'Géneros');
    const fechaHoy = formatearFechaEvento(new Date());

    // --- RENDERIZADO ---
    return (
        <>
            {/* --- Acordeones Móviles (ACTUALIZADOS) --- */}
            
            <div className="filtros-moviles">
                {/* Acordeón Derecha (Lugares) */}
                <div className="acordeon-contenedor">
                    <button
                        className={`acordeon-trigger ${openAccordion === 'lugares' ? 'active' : ''}`}
                        onClick={() => toggleAccordion('lugares')}
                    >
                        {selectedLugar === 'todos' ? 'Lugares' : lugaresData.find(l => l.id === selectedLugar)?.label}
                        <i className="bi bi-chevron-down"></i>
                    </button>
                    <div ref={tiposPanelRef} className="acordeon-panel" style={getPanelStyle('lugares', tiposPanelRef)}>
                        <div className="acordeon-contenido">
                            {/* Botón para deseleccionar */}
                            <button
                                onClick={() => handleLugarSelect('todos', 'Géneros')} // Pasa 'todos' y el título por defecto
                                className={`elemento-barra-lateral-derecha ${selectedLugar === 'todos' ? 'filtro-activo' : ''}`} // Clase para indicar activo
                                style={{ background: 'none', border: 'none', width: '100%', padding: '10px 12px', textAlign: 'left', cursor: 'pointer' }} // Estilo base botón
                            >
                                <span id="mostrarTodos" style={{ fontWeight: selectedLugar === 'todos' ? 'bold' : 'normal' }}><i className="bi bi-grip-vertical"></i> Mostrar Todos </span>
                            </button>
                            {lugaresData.map((item) => (
                                // Usamos button en lugar de Link para manejar el clic
                                <button
                                    key={item.id}
                                    onClick={() => handleLugarSelect(item.id, item.label)}
                                    className={`elemento-barra-lateral-derecha ${selectedLugar === item.id ? 'filtro-activo' : ''}`} // Clase para indicar activo
                                    style={{ background: 'none', border: 'none', width: '100%', padding: 0, textAlign: 'left', cursor: 'pointer' }} // Estilo base botón
                                >
                                    <img src={item.img} alt={item.alt} />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Acordeón Izquierda (Géneros/Subtipos) */}
                <div className="acordeon-contenedor">
                    <button
                        className={`acordeon-trigger ${openAccordion === 'subtipos' ? 'active' : ''}`}
                        onClick={() => toggleAccordion('subtipos')}
                    >
                        {selectedSubtipo === 'todos' ? leftSidebarTitle : leftSidebarData.find(s => s.id === selectedSubtipo)?.label}
                        <i className="bi bi-chevron-down"></i>
                    </button>
                    <div ref={generosPanelRef} className="acordeon-panel" style={getPanelStyle('subtipos', generosPanelRef)}>
                        <div className="acordeon-contenido">
                            {/* Botón para deseleccionar */}
                            <button
                                onClick={() => handleSubtipoSelect('todos')}
                                className={`elemento-barra-lateral ${selectedSubtipo === 'todos' ? 'filtro-activo' : ''}`}
                                style={{ background: 'none', border: 'none', width: '100%', padding: '10px 12px', textAlign: 'left', cursor: 'pointer' }}
                            >
                                <span id="mostrarTodos" style={{ fontWeight: selectedSubtipo === 'todos' ? 'bold' : 'normal' }}><i className="bi bi-grip-vertical"></i> Mostrar Todos </span>
                            </button>
                            {leftSidebarData.map((item) => (
                                // Usamos button en lugar de Link
                                <button
                                    key={item.id}
                                    onClick={() => handleSubtipoSelect(item.id)}
                                    className={`elemento-barra-lateral ${selectedSubtipo === item.id ? 'filtro-activo' : ''}`}
                                    style={{ background: 'none', border: 'none', width: '100%', padding: 0, textAlign: 'left', cursor: 'pointer' }}
                                >
                                    <img src={item.img} alt={item.alt} />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="contenedor-principal-fondo">
                {/* --- Barra Lateral Izquierda (Desktop - ACTUALIZADA) --- */}
                <div className="barra-lateral-izquierda">
                    <h4 className="titulo-barra-lateral">{leftSidebarTitle}</h4>
                    {/* Botón para deseleccionar */}
                    <button
                        onClick={() => handleSubtipoSelect('todos')}
                        className={`elemento-barra-lateral ${selectedSubtipo === 'todos' ? 'filtro-activo' : ''}`}
                        style={{ background: 'none', border: 'none', width: '100%', padding: '10px 12px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    >
                        
                        <span id="mostrarTodos" style={{ fontWeight: selectedSubtipo === 'todos' ? 'bold' : 'normal', color: 'var(--color-letra)' }}><i className="bi bi-grip-vertical"></i> Mostrar Todos </span>
                    </button>
                    {leftSidebarData.map((item) => (
                        // Usamos button en lugar de Link
                        <button
                            key={item.id}
                            onClick={() => handleSubtipoSelect(item.id)}
                            className={`elemento-barra-lateral ${selectedSubtipo === item.id ? 'filtro-activo' : ''}`} // Clase para indicar activo
                            style={{ background: 'none', border: 'none', width: '100%', padding: 0, textAlign: 'left', cursor: 'pointer' }} // Estilo base botón
                        >
                            <img src={item.img} alt={item.alt} />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>

                {/* --- Contenido Principal (ACTUALIZADO con eventos filtrados) --- */}
                <div className="contenido-principal">
                    <Link to="/buscar" className="banner">
                        <h2>{localidadActual.nombre}</h2>
                        <p>{fechaHoy}</p>
                    </Link>

                    {/* Sección Eventos Destacados */}
                    <EstadoConsulta {...propsEstado(destacados)}>
                        {hayFiltros && (
                            <button type="button" onClick={limpiarFiltros}>Limpiar filtros</button>
                        )}
                    </EstadoConsulta>
                    {itemsDe(destacados).length > 0 && (
                        <div className="eventos-destacados">
                            {itemsDe(destacados).map(evento => (
                                <EventoCard key={evento.id} evento={evento} />
                            ))}
                        </div>
                    )}

                    {/* Sección Recomendados */}
                    <div className="secciones">
                        <h6>Tus eventos favoritos juntos para que puedas disfrutarlos</h6>
                        <h2>Recomendados</h2>
                        <EstadoConsulta {...propsEstado(recomendados)} />
                        {itemsDe(recomendados).length > 0 && (
                            <div className="eventos-recomendados">
                                {itemsDe(recomendados).map(evento => (
                                    <EventoCard key={evento.id} evento={evento} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Sección Amigos: sin datos de asistencia hasta la Fase 6, solo estado vacío honesto */}
                    {autenticado && (
                        <div className="secciones">
                            <h6>Ir con amigos lo hace mas inolvidable</h6>
                            <h2>Algunos de tus amigos irán…</h2>
                            <div className="eventos-recomendados"> {/* Usa la misma clase para carrusel */}
                                <p className="estado-consulta">
                                    Cuando tus amigos confirmen que van a un evento, lo vas a ver acá.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Sección Likeados */}
                    <div className="secciones">
                        <h6>Los eventos que mas les gustan a todos...</h6>
                        <h2>Los mas likeados</h2>
                        <EstadoConsulta {...propsEstado(likeados)} />
                        {itemsDe(likeados).length > 0 && (
                            <div className="eventos-likeados-grid">
                                {itemsDe(likeados).map(evento => (
                                    <EventoCard key={evento.id} evento={evento} />
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* --- Barra Lateral Derecha (Desktop - ACTUALIZADA) --- */}
                <div className="barra-lateral-derecha">
                    <h4 className="titulo-barra-lateral">Lugares</h4>
                    {/* Botón para deseleccionar */}
                    <button
                        onClick={() => handleLugarSelect('todos', 'Géneros')} // Pasa 'todos' y el título por defecto
                        className={`elemento-barra-lateral-derecha ${selectedLugar === 'todos' ? 'filtro-activo' : ''}`}
                        style={{ background: 'none', border: 'none', width: '100%', padding: '8px 10px', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    >
                        {/* Placeholder para imagen */}
                        
                        <span id="mostrarTodos" style={{ fontWeight: selectedLugar === 'todos' ? 'bold' : 'normal', color: 'var(--color-letra)' }}><i className="bi bi-grip-vertical"></i> Mostrar Todos </span>
                    </button>
                    {lugaresData.map((item) => (
                        // Usamos button en lugar de Link
                        <button
                            key={item.id}
                            onClick={() => handleLugarSelect(item.id, item.label)}
                            className={`elemento-barra-lateral-derecha ${selectedLugar === item.id ? 'filtro-activo' : ''}`} // Clase para indicar activo
                            style={{ background: 'none', border: 'none', width: '100%', padding: 0, textAlign: 'left', cursor: 'pointer' }} // Estilo base botón
                        >
                            <img src={item.img} alt={item.alt} />
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        </>
    );
}

export default IniciarPrincipal;