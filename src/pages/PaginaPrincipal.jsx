import React, { useState, useRef, useMemo, useEffect } from 'react'; // Import React y hooks necesarios
import { Link } from 'react-router-dom';
import { useLocalidad } from '../context/LocalidadContext';
import '../css/Iniciar2-0.css'; // Mantenemos el CSS

// --- Componentes Reutilizables (AmigosAsistiran, EventoCard - sin cambios) ---
const AmigosAsistiran = ({ amigos = [] }) => {
    const limiteAmigos = 4;
    const amigosVisibles = amigos.slice(0, limiteAmigos);
    const amigosOcultos = amigos.length - limiteAmigos;
    return (
        <div className="Amigos-que-asistiran">
            {amigosVisibles.map((amigo, index) => (
                <img key={index} src={amigo.src} alt={amigo.alt} />
            ))}
            {amigosOcultos > 0 && (
                <div className="circulo-amigos-adicionales">+{amigosOcultos}</div>
            )}
        </div>
    );
};

const EventoCard = ({ evento }) => {
    return (
        <Link to={`/vista-previa/${evento.id}`} className="tarjeta-recomendado">
            <img src={evento.imagen} className="foto-event" alt={evento.titulo} />
            <div className="informacion">
                <p>{evento.titulo}<br />{evento.fecha}</p>
            </div>
            {evento.amigos && evento.amigos.length > 0 && (
                <AmigosAsistiran amigos={evento.amigos} />
            )}
            {evento.likes !== undefined && (
                <div className="Contador-de-likes">
                    <h5><i className="bi bi-heart-fill"></i> {evento.likes}</h5>
                </div>
            )}
        </Link>
    );
};
// --- Fin Componentes Reutilizables ---


// --- DATOS Y FILTROS ---

// Definimos los datos iniciales para las barras laterales
const initialLeftSidebarData = [
    { id: 'techno', img: '/img/Generos/TECHNO.jpg', alt: 'Techno', label: 'Techno', type: 'genero' },
    { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', alt: 'Cachengue', label: 'Cachengue', type: 'genero' },
    { id: 'trap', img: '/img/Generos/TRAP.jpg', alt: 'Trap', label: 'Trap', type: 'genero' },
    { id: 'reggaeton', img: '/img/Generos/REGUETTON.jpg', alt: 'Reggaeton', label: 'Reggaeton', type: 'genero' },
    { id: 'rock', img: '/img/Generos/ROCK.jpg', alt: 'Rock', label: 'Rock', type: 'genero' },
    { id: 'pop', img: '/img/Generos/POP.jpg', alt: 'Pop', label: 'Pop', type: 'genero' },
    { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', alt: 'Electrónica', label: 'Electrónica', type: 'genero' },
    { id: 'indie', img: '/img/Generos/INDIE.jpg', alt: 'Indie', label: 'Indie', type: 'genero' },
    { id: 'jazz', img: '/img/Generos/JAZZ.jpg', alt: 'Jazz', label: 'Jazz', type: 'genero' },
    { id: 'melodico', img: '/img/Generos/MELODICO.jpg', alt: 'Melódico', label: 'Melódico', type: 'genero' },
    { id: 'rap', img: '/img/Generos/RAP.jpg', alt: 'Rap x Freestyle', label: 'Rap x Freestyle', type: 'genero' },
    { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', alt: 'Folklore', label: 'Folklore', type: 'genero' },
];

const lugaresData = [
    { id: 'bares', img: '/img/LugaresCont/BAR.jpg', alt: 'Bares', label: 'Bares', type: 'lugar' },
    { id: 'boliches', img: '/img/LugaresCont/BOLICHE.jpg', alt: 'Boliche', label: 'Boliches', type: 'lugar' },
    { id: 'festivales', img: '/img/LugaresCont/FESTIVAL.jpg', alt: 'Festivales', label: 'Festivales', type: 'lugar' },
    { id: 'standups', img: '/img/LugaresCont/STANDUP.jpg', alt: 'Stand Ups', label: 'Stand Ups', type: 'lugar' },
    { id: 'conciertos', img: '/img/LugaresCont/CONCIERTO.jpg', alt: 'Conciertos', label: 'Conciertos', type: 'lugar' },
    { id: 'teatro', img: '/img/LugaresCont/OBRADETEATRO.jpg', alt: 'Obras de Teatro', label: 'Obras de Teatro', type: 'lugar' },
    { id: 'degustaciones', img: '/img/LugaresCont/DEGUSTACIONES.jpg', alt: 'Degustaciones', label: 'Degustaciones', type: 'lugar' },
    { id: 'restaurantes', img: '/img/LugaresCont/RESTAURANT.jpg', alt: 'Restaurantes', label: 'Restaurantes', type: 'lugar' },
    { id: 'centrosculturales', img: '/img/LugaresCont/CENTROCULT.jpg', alt: 'Centros Culturales', label: 'Centros Culturales', type: 'lugar' },
    { id: 'ferias', img: '/img/LugaresCont/FERIAS.jpg', alt: 'Ferias', label: 'Ferias', type: 'lugar' },
    { id: 'cineairelibre', img: '/img/LugaresCont/CINEALAIRE.jpg', alt: 'Cine al Aire Libre', label: 'Cine al Aire Libre', type: 'lugar' },
    { id: 'museos', img: '/img/LugaresCont/MUSEO.jpg', alt: 'Museos', label: 'Museos', type: 'lugar' },
    { id: 'penas', img: '/img/LugaresCont/PENAS.jpg', alt: 'Peñas', label: 'Peñas', type: 'lugar' },

    { id: 'cines', img: '/img/LugaresCont/CINE.jpg', alt: 'Cines', label: 'Cines', type: 'lugar' },
    { id: 'casinos', img: '/img/LugaresCont/CASINO.jpg', alt: 'Casinos', label: 'Casinos', type: 'lugar' },
    { id: 'bodegas', img: '/img/LugaresCont/BODEGA.jpg', alt: 'Bodegas', label: 'Bodegas', type: 'lugar' },
    // --- FIN DE CAMBIOS ---
];

// Datos para la barra izquierda SEGÚN el lugar seleccionado en la derecha
const subtiposPorLugar = {
    todos: initialLeftSidebarData, // Estado inicial
    bares: [
        { id: 'cerveceria', img: '/img/Subtipos/cerveceria.jpg', label: 'Cervecería', type: 'subtipo-bar' },
        { id: 'vinoteca', img: '/img/Subtipos/vinoteca.jpg', label: 'Vinoteca', type: 'subtipo-bar' },
        // { id: 'tapas', img: '/img/Subtipos/tapas.jpg', label: 'Bar de Tapas', type: 'subtipo-bar' },
        { id: 'cocteleria', img: '/img/Subtipos/cocteleria.jpg', label: 'Coctelería', type: 'subtipo-bar' },
    ],
    boliches: [ // Los géneros musicales originales
        { id: 'techno', img: '/img/Generos/TECHNO.jpg', label: 'Techno', type: 'subtipo-boliche' },
        { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', label: 'Cachengue', type: 'subtipo-boliche' },
        { id: 'trap', img: '/img/Generos/TRAP.jpg', label: 'Trap', type: 'subtipo-boliche' },
        { id: 'reggaeton', img: '/img/Generos/REGUETTON.jpg', label: 'Reggaeton', type: 'subtipo-boliche' },
        { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', label: 'Electrónica', type: 'subtipo-boliche' },
    ],
    // Puedes añadir más mapeos aquí para otros lugares si tienen subtipos relevantes
    // Por ejemplo, para 'degustaciones':
    degustaciones: [
        { id: 'vinos', img: '/img/Subtipos/vinos.jpg', label: 'Vinos', type: 'subtipo-degustacion' },
        { id: 'cervezas', img: '/img/Subtipos/cervezas.jpg', label: 'Cervezas', type: 'subtipo-degustacion' },
        { id: 'quesos', img: '/img/Subtipos/quesos.jpg', label: 'Quesos', type: 'subtipo-degustacion' },
    ],
    restaurantes: [
        { id: 'parrilla', img: '/img/Subtipos/parrilla.jpg', label: 'Parrilla', type: 'subtipo-restaurante' },
        { id: 'sushi', img: '/img/Subtipos/sushi.jpg', label: 'Sushi', type: 'subtipo-restaurante' },
        { id: 'italiana', img: '/img/Subtipos/italiana.jpg', label: 'Italiana', type: 'subtipo-restaurante' },
        { id: 'mexicana', img: '/img/Subtipos/mexicana.jpg', label: 'Mexicana', type: 'subtipo-restaurante' },
        { id: 'vegano', img: '/img/Subtipos/vegano.jpg', label: 'Vegano', type: 'subtipo-restaurante' },
        { id: 'tenedorLibre', img: '/img/Subtipos/tenedorLibre.jpg', label: 'Tenedor Libre', type: 'subtipo-restaurante' },
    ],
    penas: [
        { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', label: 'Folklore', type: 'subtipo-pena' },
        { id: 'tango', img: '/img/Subtipos/tango.jpg', label: 'Tango', type: 'subtipo-pena' },
        { id: 'chamame', img: '/img/Subtipos/chamame.jpg', label: 'Chamame', type: 'subtipo-pena' },
    ],
    // --- INICIO DE CAMBIOS ---
    conciertos: [
        { id: 'rock', img: '/img/Generos/ROCK.jpg', label: 'Rock', type: 'subtipo-concierto' },
        { id: 'jazz', img: '/img/Generos/JAZZ.jpg', label: 'Jazz', type: 'subtipo-concierto' },
        { id: 'melodico', img: '/img/Generos/MELODICO.jpg', label: 'Melódico', type: 'subtipo-concierto' },
        { id: 'pop', img: '/img/Generos/POP.jpg', label: 'Pop', type: 'subtipo-concierto' },
        { id: 'rap', img: '/img/Generos/RAP.jpg', label: 'Rap x Freestyle', type: 'subtipo-concierto' },
        { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', label: 'Folklore', type: 'subtipo-concierto' },
    ],
    festivales: [
        { id: 'techno', img: '/img/Generos/TECHNO.jpg', label: 'Techno', type: 'subtipo-festival' },
        { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', label: 'Cachengue', type: 'subtipo-festival' },
        { id: 'rock', img: '/img/Generos/ROCK.jpg', label: 'Rock', type: 'subtipo-festival' },
        { id: 'pop', img: '/img/Generos/POP.jpg', label: 'Pop', type: 'subtipo-festival' },
        { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', label: 'Electrónica', type: 'subtipo-festival' },
    ],
    ferias: [
        { id: 'artesanal', img: '/img/Subtipos/artesanal.jpg', label: 'Artesanal', type: 'subtipo-feria' },
        { id: 'gastronomica', img: '/img/Subtipos/gastronomica.jpg', label: 'Gastronómica', type: 'subtipo-feria' },
        { id: 'ropa', img: '/img/Subtipos/feriaderopa.jpg', label: 'Ropa', type: 'subtipo-feria' },
    ],
    bodegas: [
        { id: 'degustacion_vinos', img: '/img/Subtipos/vinos.jpg', label: 'Degustación de Vinos', type: 'subtipo-bodega' },
        { id: 'visita_guiada', img: '/img/Subtipos/visitaguiada.jpg', label: 'Visita Guiada', type: 'subtipo-bodega' },
    ],
    // --- FIN DE CAMBIOS ---
};

// Datos de EVENTOS (ahora con categorías para filtrar)
const todosLosEventos = [


    // Eventos Destacados
    { id: 1, imagen: '/img/img-eventos/image 24.png', titulo: 'Nanutria', fecha: '14/09', categoria: 'standups', subtipo: null, seccion: 'destacados' },
    { id: 2, imagen: '/img/img-eventos/image 26.png', titulo: 'Freud', fecha: '14/09', categoria: 'teatro', subtipo: null, seccion: 'destacados' },
    { id: 3, imagen: '/img/img-eventos/image 27.png', titulo: 'Talk', fecha: '14/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },
    { id: 4, imagen: '/img/img-eventos/image 27.png', titulo: 'Charla Motivacional', fecha: '15/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },
    { id: 5, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate Filosófico', fecha: '16/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },
    { id: 32, imagen: '/img/img-eventos/image 24.png', titulo: 'Nanutria', fecha: '14/09', categoria: 'standups', subtipo: null, seccion: 'destacados' },
    { id: 33, imagen: '/img/img-eventos/image 26.png', titulo: 'Freud', fecha: '14/09', categoria: 'teatro', subtipo: null, seccion: 'destacados' },
    { id: 34, imagen: '/img/img-eventos/image 27.png', titulo: 'Talk', fecha: '14/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },
    { id: 35, imagen: '/img/img-eventos/image 27.png', titulo: 'Charla Motivacional', fecha: '15/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },
    { id: 36, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate Filosófico', fecha: '16/09', categoria: 'centrosculturales', subtipo: null, seccion: 'destacados' },


    // Recomendados
    { id: 6, imagen: '/img/img-eventos/fiesta.jpg', titulo: 'Peña Cordoba', fecha: '14/09', categoria: 'penas', subtipo: 'folklore', seccion: 'recomendados' },
    { id: 7, imagen: '/img/img-eventos/image 1.png', titulo: 'Festival Cachengue', fecha: '14/09', categoria: 'festivales', subtipo: 'cachengue', seccion: 'recomendados' },
    { id: 8, imagen: '/img/img-eventos/image 15.png', titulo: 'Degustación Vinos', fecha: '14/09', categoria: 'degustaciones', subtipo: 'vinos', seccion: 'recomendados' },
    { id: 9, imagen: '/img/img-eventos/image 15.png', titulo: 'Noche de Sushi', fecha: '14/09', categoria: 'restaurantes', subtipo: 'sushi', seccion: 'recomendados' },
    { id: 10, imagen: '/img/img-eventos/image 15.png', titulo: 'Asado Amigos Parrilla', fecha: '14/09', categoria: 'restaurantes', subtipo: 'parrilla', seccion: 'recomendados' },


    // Amigos
    {
        id: 11, imagen: '/img/img-eventos/image 13.png', titulo: 'Peña Salta', fecha: '14/09', categoria: 'penas', subtipo: 'folklore', seccion: 'amigos',
        amigos: [ /* ... amigos ... */ { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' }, { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' }, { src: '/img/Perfiles/𝑰𝑵𝑬𝑫AYBL__°officialЩП_.sos🫟', alt: 'Amigo 5' }, { src: '/img/Perfiles/fy.jpg', alt: 'Amigo 4' }]
    },
    {
        id: 12, imagen: '/img/img-eventos/image 15.png', titulo: 'Bad Bunny Concierto', fecha: '16/09', categoria: 'conciertos', subtipo: 'reggaeton', seccion: 'amigos',
        amigos: [ /* ... amigos ... */ { src: '/img/Perfiles/botella.jpg', alt: 'Amigo 3' }, { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' }, { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' }, { src: '/img/Perfiles/cheezzy🧌 on TikTok.jpg', alt: 'Amigo 4' }, { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' }, { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' }, { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' }, { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' }]
    },
    {
        id: 13, imagen: '/img/img-eventos/image 13.png', titulo: 'Fiesta Bresh', fecha: '14/09', categoria: 'boliches', subtipo: 'cachengue', seccion: 'amigos',
        amigos: [ /* ... amigos ... */ { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' }, { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' }, { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' }, { src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }]
    },
    { id: 14, imagen: '/img/img-eventos/image 13.png', titulo: 'After Office Bar', fecha: '14/09', categoria: 'bares', subtipo: 'cocteleria', seccion: 'amigos', amigos: [] },
    { id: 15, imagen: '/img/img-eventos/image 13.png', titulo: 'Cine Club Cultural', fecha: '14/09', categoria: 'centrosculturales', subtipo: null, seccion: 'amigos', amigos: [{ src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }] },


    // Likeados
    { id: 16, imagen: '/img/img-eventos/image 24.png', titulo: 'Concierto Rock', fecha: '14/09', categoria: 'conciertos', subtipo: 'rock', seccion: 'likeados', likes: 256 },
    { id: 17, imagen: '/img/img-eventos/image 24.png', titulo: 'Stand Up de Comedia', fecha: '14/09', categoria: 'standups', subtipo: null, seccion: 'likeados', likes: 223 },
    { id: 18, imagen: '/img/img-eventos/image 24.png', titulo: 'Noche de Trap Boliche', fecha: '14/09', categoria: 'boliches', subtipo: 'trap', seccion: 'likeados', likes: 189 },
    { id: 19, imagen: '/img/img-eventos/image 24.png', titulo: 'Festival Jazz', fecha: '14/09', categoria: 'festivales', subtipo: 'jazz', seccion: 'likeados', likes: 150 },
    { id: 20, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro Clásica', fecha: '14/09', categoria: 'teatro', subtipo: null, seccion: 'likeados', likes: 120 },
    { id: 21, imagen: '/img/Generos/TECHNO.jpg', titulo: 'Techno Fest', fecha: '15/09', categoria: 'festivales', subtipo: 'techno', seccion: 'likeados', likes: 310 },
    { id: 22, imagen: '/img/LugaresCont/BAR.jpg', titulo: 'Bar After Dark', fecha: '16/09', categoria: 'bares', subtipo: 'cocteleria', seccion: 'likeados', likes: 180 },
    { id: 23, imagen: '/img/Generos/REGUETTON.jpg', titulo: 'Reggaeton Old School', fecha: '17/09', categoria: 'boliches', subtipo: 'reggaeton', seccion: 'likeados', likes: 290 },
    { id: 24, imagen: '/img/img-eventos/image 24.png', titulo: 'Concierto Rock', fecha: '14/09', categoria: 'conciertos', subtipo: 'rock', seccion: 'likeados', likes: 256 },
    { id: 25, imagen: '/img/img-eventos/image 24.png', titulo: 'Stand Up de Comedia', fecha: '14/09', categoria: 'standups', subtipo: null, seccion: 'likeados', likes: 223 },
    { id: 26, imagen: '/img/img-eventos/image 24.png', titulo: 'Noche de Trap Boliche', fecha: '14/09', categoria: 'boliches', subtipo: 'trap', seccion: 'likeados', likes: 189 },
    { id: 27, imagen: '/img/img-eventos/image 24.png', titulo: 'Festival Jazz', fecha: '14/09', categoria: 'festivales', subtipo: 'jazz', seccion: 'likeados', likes: 150 },
    { id: 28, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro Clásica', fecha: '14/09', categoria: 'teatro', subtipo: null, seccion: 'likeados', likes: 120 },
    { id: 29, imagen: '/img/Generos/TECHNO.jpg', titulo: 'Techno Fest', fecha: '15/09', categoria: 'festivales', subtipo: 'techno', seccion: 'likeados', likes: 310 },
    { id: 30, imagen: '/img/LugaresCont/BAR.jpg', titulo: 'Bar After Dark', fecha: '16/09', categoria: 'bares', subtipo: 'cocteleria', seccion: 'likeados', likes: 180 },
    { id: 31, imagen: '/img/Generos/REGUETTON.jpg', titulo: 'Reggaeton Old School', fecha: '17/09', categoria: 'boliches', subtipo: 'reggaeton', seccion: 'likeados', likes: 290 },

    // Agrega más eventos con 'categoria' y 'subtipo' (si aplica)
];

// --- Componente Principal de la Página ---

function IniciarPrincipal() {
    const { localidadActual } = useLocalidad();

    // --- ESTADOS PARA FILTROS ---
    const [selectedLugar, setSelectedLugar] = useState('todos'); // ID del lugar seleccionado ('todos', 'bares', 'boliches', etc.)
    const [selectedSubtipo, setSelectedSubtipo] = useState('todos'); // ID del subtipo seleccionado ('todos', 'techno', 'cerveceria', etc.)
    const [leftSidebarTitle, setLeftSidebarTitle] = useState('Géneros'); // Título dinámico para barra izquierda
    const [leftSidebarData, setLeftSidebarData] = useState(initialLeftSidebarData); // Datos dinámicos para barra izquierda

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
    useEffect(() => {
        // Creamos el elemento script
        const script = document.createElement('script');
        script.src = 'https://cdn.jotfor.ms/agent/embedjs/019a35e6298e7fba98a93daa086316a91047/embed.js';
        script.async = true; // Buena práctica para que no bloquee la carga
        script.id = 'jotform-agent-script'; // Le damos un ID para encontrarlo

        // Evitamos añadirlo si ya existe (importante)
        if (!document.getElementById(script.id)) {
            document.body.appendChild(script); // Lo añadimos al final del <body>
        }

        // Función de limpieza: se ejecuta cuando el componente se "desmonta"
        return () => {
            const existingScript = document.getElementById(script.id);
            if (existingScript) {
                // Si existe, lo eliminamos para limpiar
                document.body.removeChild(existingScript);
            }
        };
    }, []); // El array vacío [] asegura que esto se ejecute SÓLO UNA VEZ

    // --- FILTRADO DE EVENTOS (usando useMemo para optimizar) ---
    const eventosFiltrados = useMemo(() => {
        return todosLosEventos.filter(evento => {
            const lugarMatch = selectedLugar === 'todos' || evento.categoria === selectedLugar;
            const subtipoMatch = selectedSubtipo === 'todos' || evento.subtipo === selectedSubtipo;
            return lugarMatch && subtipoMatch;
        });
    }, [selectedLugar, selectedSubtipo]); // Recalcular solo si cambian los filtros


    // Separar eventos filtrados por sección para renderizar
    const eventosDestacadosFiltrados = eventosFiltrados.filter(e => e.seccion === 'destacados');
    const recomendadosFiltrados = eventosFiltrados.filter(e => e.seccion === 'recomendados');
    const amigosFiltrados = eventosFiltrados.filter(e => e.seccion === 'amigos');
    const likeadosFiltrados = eventosFiltrados.filter(e => e.seccion === 'likeados');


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
                                <span id="mostrarTodos" style={{ fontWeight: selectedLugar === 'todos' ? 'bold' : 'normal' }}><i class="bi bi-grip-vertical"></i> Mostrar Todos </span>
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
                                <span id="mostrarTodos" style={{ fontWeight: selectedSubtipo === 'todos' ? 'bold' : 'normal' }}><i class="bi bi-grip-vertical"></i> Mostrar Todos </span>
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
                        
                        <span id="mostrarTodos" style={{ fontWeight: selectedSubtipo === 'todos' ? 'bold' : 'normal', color: 'var(--color-letra)' }}><i class="bi bi-grip-vertical"></i> Mostrar Todos </span>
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
                    <Link to="/vista-previa" className="banner">
                        <h2>{localidadActual.nombre}</h2>
                        <p>Viernes 22, Agosto</p>
                    </Link>

                    {/* Sección Eventos Destacados */}
                    {eventosDestacadosFiltrados.length > 0 && (
                        <div className="eventos-destacados">
                            {eventosDestacadosFiltrados.map(evento => (
                                <EventoCard key={evento.id} evento={evento} />
                            ))}
                        </div>
                    )}

                    {/* Sección Recomendados */}
                    {recomendadosFiltrados.length > 0 && (
                        <div className="secciones">
                            <h6>Tus eventos favoritos juntos para que puedas disfrutarlos</h6>
                            <h2>Recomendados</h2>
                            <div className="eventos-recomendados">
                                {recomendadosFiltrados.map(evento => (
                                    <EventoCard key={evento.id} evento={evento} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Sección Amigos */}
                    {amigosFiltrados.length > 0 && (
                        <div className="secciones">
                            <h6>Ir con amigos lo hace mas inolvidable</h6>
                            <h2>Algunos de tus amigos iran...</h2>
                            <div className="eventos-recomendados"> {/* Usa la misma clase para carrusel */}
                                {amigosFiltrados.map(evento => (
                                    <EventoCard key={evento.id} evento={evento} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Sección Likeados */}
                    {likeadosFiltrados.length > 0 && (
                        <div className="secciones">
                            <h6>Los eventos que mas les gustan a todos...</h6>
                            <h2>Los mas likeados</h2>
                            <div className="eventos-likeados-grid">
                                {likeadosFiltrados.map(evento => (
                                    <EventoCard key={evento.id} evento={evento} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Mensaje si no hay resultados */}
                    {eventosFiltrados.length === 0 && (
                        <div className="sin-resultados" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-letra-secundario)' }}>
                            <p> :c No se encontraron eventos para los filtros seleccionados.</p>
                            <button
                                onClick={() => { setSelectedLugar('todos'); handleLugarSelect('todos', 'Géneros'); }}
                                style={{ background: 'var(--color-primario)', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '20px', marginTop: '15px', cursor: 'pointer' }}
                            >
                                Limpiar filtros
                            </button>
                        </div>
                    )}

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
                        
                        <span id="mostrarTodos" style={{ fontWeight: selectedLugar === 'todos' ? 'bold' : 'normal', color: 'var(--color-letra)' }}><i class="bi bi-grip-vertical"></i> Mostrar Todos </span>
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