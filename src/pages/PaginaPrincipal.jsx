import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLocalidad } from '../context/LocalidadContext';
// Asegúrate que la ruta del CSS sea correcta.
import '../css/Iniciar2-0.css'; // <-- Asegúrate que esta ruta sea correcta

/**
 * Componente para renderizar la lista de amigos (basado en iniciar2-0.js)
 * Acepta un array de objetos { src, alt }
 */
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
        <div className="circulo-amigos-adicionales">
          +{amigosOcultos}
        </div>
      )}
    </div>
  );
};

// --- Componente Nuevo: Tarjeta de Evento ---
/**
 * Componente reutilizable para mostrar una tarjeta de evento.
 * Acepta un objeto 'evento' con: id, imagen, titulo, fecha, amigos (opc), likes (opc)
 */
const EventoCard = ({ evento }) => {
  return (
    // Usamos Link para que toda la tarjeta sea clickeable
    <Link to={`/vista-previa/${evento.id}`} className="tarjeta-recomendado">
      <img src={evento.imagen} className="foto-event" alt={evento.titulo} />
      <div className="informacion">
        <p>{evento.titulo}<br />{evento.fecha}</p>
      </div>

      {/* Renderizado condicional de amigos o likes */}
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


// --- Datos Estáticos (Expandidos) ---

const generosMusicales = [
  { img: '/img/img-eventos/fiesta.jpg', alt: 'Techno', label: 'Techno' },
  { img: '/img/img-eventos/image 1.png', alt: 'Cachengue', label: 'Cachengue' },
  { img: '/img/img-eventos/image 18.png', alt: 'Folklore', label: 'Folklore' },
  { img: '/img/img-eventos/image 24.png', alt: 'Trap', label: 'Trap' },
  { img: '/img/img-eventos/image 24.png', alt: 'Reggaeton', label: 'Reggaeton' },
  { img: '/img/img-eventos/image 24.png', alt: 'Rock', label: 'Rock' },
  { img: '/img/img-eventos/image 1.png', alt: 'Pop', label: 'Pop' },
  { img: '/img/img-eventos/fiesta.jpg', alt: 'Electrónica', label: 'Electrónica' },
  { img: '/img/img-eventos/image 18.png', alt: 'Indie', label: 'Indie' },
  { img: '/img/img-eventos/image 24.png', alt: 'Jazz', label: 'Jazz' },
  { img: '/img/img-eventos/image 24.png', alt: 'Melódico', label: 'Melódico' },
  { img: '/img/img-eventos/image 24.png', alt: 'Rap x Freestyle', label: 'Rap x Freestyle' },
];

// Renombrado a 'lugaresData' y expandido
const lugaresData = [
  { img: '/img/img-eventos/image 24.png', alt: 'Bares', label: 'Bares' },
  { img: '/img/img-eventos/image 26.png', alt: 'Boliche', label: 'Boliches' },
  { img: '/img/img-eventos/image 27.png', alt: 'Peñas', label: 'Peñas' },
  { img: '/img/img-eventos/image 24.png', alt: 'Festivales', label: 'Festivales' },
  { img: '/img/img-eventos/image 24.png', alt: 'Stand Ups', label: 'Stand Ups' },
  { img: '/img/img-eventos/image 26.png', alt: 'Conciertos', label: 'Conciertos' },
  { img: '/img/img-eventos/image 24.png', alt: 'Obras de Teatro', label: 'Obras de Teatro' },
  { img: '/img/img-eventos/image 1.png', alt: 'Degustaciones', label: 'Degustaciones' },
  { img: '/img/img-eventos/image 15.png', alt: 'Restaurantes', label: 'Restaurantes' },
  { img: '/img/img-eventos/image 27.png', alt: 'Centros Culturales', label: 'Centros Culturales' },
  { img: '/img/img-eventos/image 26.png', alt: 'Ferias', label: 'Ferias' },
  { img: '/img/img-eventos/image 24.png', alt: 'Cine al Aire Libre', label: 'Cine al Aire Libre' },
  { img: '/img/img-eventos/image 24.png', alt: 'Museos', label: 'Museos' },
];

// --- Datos de Eventos (Refactorizados para el buscador) ---

const eventosDestacadosData = [
  { id: 1, imagen: '/img/img-eventos/image 24.png', titulo: 'Nanutria', fecha: '14/09' },
  { id: 2, imagen: '/img/img-eventos/image 26.png', titulo: 'Freud', fecha: '14/09' },
  { id: 3, imagen: '/img/img-eventos/image 27.png', titulo: 'Talk', fecha: '14/09' },
  { id: 4, imagen: '/img/img-eventos/image 27.png', titulo: 'Charla Motivacional', fecha: '15/09' },
  { id: 5, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 6, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 7, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 8, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 9, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 10, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 11, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
  { id: 12, imagen: '/img/img-eventos/image 27.png', titulo: 'Debate', fecha: '16/09' },
];

const recomendadosData = [
  { id: 6, imagen: '/img/img-eventos/fiesta.jpg', titulo: 'Peña Cordoba', fecha: '14/09' },
  { id: 7, imagen: '/img/img-eventos/image 1.png', titulo: 'Festival Cachengue', fecha: '14/09' },
  { id: 8, imagen: '/img/img-eventos/image 15.png', titulo: 'Degustación Vinos', fecha: '14/09' },
  { id: 9, imagen: '/img/img-eventos/image 15.png', titulo: 'Noche de Sushi', fecha: '14/09' },
  { id: 10, imagen: '/img/img-eventos/image 15.png', titulo: 'Asado Amigos', fecha: '14/09' },
];

const amigosData = [
  {
    id: 11,
    imagen: '/img/img-eventos/image 13.png',
    titulo: 'Peña Salta',
    fecha: '14/09',
    amigos: [
      { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
      { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
      { src: '/img/Perfiles/𝑰𝑵𝑬𝑫AYBL__°officialЩП_.sos🫟', alt: 'Amigo 5' },
      { src: '/img/Perfiles/fy.jpg', alt: 'Amigo 4' }
    ]
  },
  {
    id: 12,
    imagen: '/img/img-eventos/image 15.png',
    titulo: 'Bad Bunny',
    fecha: '16/09',
    amigos: [
      { src: '/img/Perfiles/botella.jpg', alt: 'Amigo 3' },
      { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' },
      { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
      { src: '/img/Perfiles/cheezzy🧌 on TikTok.jpg', alt: 'Amigo 4' },
      { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
      { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
      { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
      { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' }
    ]
  },
  {
    id: 13,
    imagen: '/img/img-eventos/image 13.png',
    titulo: 'Fiesta Bresh',
    fecha: '14/09',
    amigos: [
      { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
      { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
      { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
      { src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }
    ]
  },
  { id: 14, imagen: '/img/img-eventos/image 13.png', titulo: 'After Office', fecha: '14/09', amigos: [] },
  { id: 15, imagen: '/img/img-eventos/image 13.png', titulo: 'Cine Club', fecha: '14/09', amigos: [{ src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }] },
];

const likeadosData = [
  { id: 16, imagen: '/img/img-eventos/image 24.png', titulo: 'Concierto Rock', fecha: '14/09', likes: 256 },
  { id: 17, imagen: '/img/img-eventos/image 24.png', titulo: 'Stand Up de Comedia', fecha: '14/09', likes: 223 },
  { id: 18, imagen: '/img/img-eventos/image 24.png', titulo: 'Noche de Trap', fecha: '14/09', likes: 189 },
  { id: 19, imagen: '/img/img-eventos/image 24.png', titulo: 'Festival Jazz', fecha: '14/09', likes: 150 },
  { id: 20, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 21, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 22, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 23, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 24, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 25, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 26, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 27, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 28, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 29, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 30, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 31, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 32, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
  { id: 33, imagen: '/img/img-eventos/image 24.png', titulo: 'Obra de Teatro', fecha: '14/09', likes: 120 },
];


// --- Componente Principal de la Página ---

function IniciarPrincipal() {
  const { localidadActual } = useLocalidad();

  // --- Lógica del Acordeón (de iniciar2-0.js) ---
  const [openAccordion, setOpenAccordion] = useState(null); // 'generos' o 'tipos'
  const generosPanelRef = useRef(null);
  const tiposPanelRef = useRef(null);

  const toggleAccordion = (panel) => {
    setOpenAccordion(openAccordion === panel ? null : panel);
  };

  // Función para obtener el estilo de altura (replicando la lógica de scrollHeight)
  const getPanelStyle = (panelName, ref) => {
    return {
      maxHeight: openAccordion === panelName ? (ref.current?.scrollHeight + 'px') : '0px'
    };
  };
  // --- Fin Lógica Acordeón ---

  // --- Lógica de Búsqueda ELIMINADA ---

  return (
    // Usamos un Fragment (<>) porque este componente será renderizado dentro de un Layout
    <>
      <div className="filtros-moviles">
        {/* Acordeón de Géneros */}
        <div className="acordeon-contenedor">
          <button
            className={`acordeon-trigger ${openAccordion === 'generos' ? 'active' : ''}`}
            onClick={() => toggleAccordion('generos')}
          >
            Generos Musicales
            <i className="bi bi-chevron-down"></i>
          </button>
          <div
            ref={generosPanelRef}
            className="acordeon-panel"
            style={getPanelStyle('generos', generosPanelRef)}
          >
            <div className="acordeon-contenido">
              {generosMusicales.map((item, index) => (
                <Link to="#" key={index} className="elemento-barra-lateral">
                  <img src={item.img} alt={item.alt} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Acordeón de Tipos de Evento (Ahora Lugares) */}
        <div className="acordeon-contenedor">
          <button
            className={`acordeon-trigger ${openAccordion === 'tipos' ? 'active' : ''}`}
            onClick={() => toggleAccordion('tipos')}
          >
            Lugares
            <i className="bi bi-chevron-down"></i>
          </button>
          <div
            ref={tiposPanelRef}
            className="acordeon-panel"
            style={getPanelStyle('tipos', tiposPanelRef)}
          >
            <div className="acordeon-contenido">
              {/* Usamos lugaresData y la clase correcta */}
              {lugaresData.map((item, index) => (
                <Link to="#" key={index} className="elemento-barra-lateral-derecha">
                  <img src={item.img} alt={item.alt} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="contenedor-principal-fondo">
        {/* --- Barra Lateral Izquierda (Desktop) --- */}
        <div className="barra-lateral-izquierda">
          {/* Título agregado */}
          <h4 className="titulo-barra-lateral">Generos</h4>
          {generosMusicales.map((item, index) => (
            <Link to="#" key={index} className="elemento-barra-lateral">
              <img src={item.img} alt={item.alt} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        {/* --- Contenido Principal --- */}
        <div className="contenido-principal">

          {/* Banner actualizado con localidad */}
          <Link to="/vista-previa" className="banner">
            <h2>{localidadActual.nombre}</h2>
            <p>Viernes 22, Agosto</p>
          </Link>

          {/* --- Buscador ELIMINADO --- */}


          <div className="eventos-destacados">
            {/* Renderizado con componente y filtro */}
            {eventosDestacadosData.map(evento => (
              <EventoCard key={evento.id} evento={evento} />
            ))}
          </div>

          <div className="secciones">
            <h6>Tus eventos favoritos juntos para que puedas disfrutarlos</h6>
            <h2>Recomendados</h2>
            <div className="eventos-recomendados">
              {/* Renderizado con componente y filtro */}
              {recomendadosData.map(evento => (
                <EventoCard key={evento.id} evento={evento} />
              ))}
            </div>
          </div>

          <div className="secciones">
            <h6>Ir con amigos lo hace mas inolvidable</h6>
            <h2>Algunos de tus amigos iran...</h2>
            <div className="eventos-recomendados">
              {/* Renderizado con componente y filtro */}
              {amigosData.map(evento => (
                <EventoCard key={evento.id} evento={evento} />
              ))}
            </div>
          </div>

          <div className="secciones">
            <h6>Los eventos que mas les gustan a todos...</h6>
            <h2>Los mas likeados</h2>
            {/* // --- CAMBIO DE CLASE ---
             // Se cambió de "eventos-recomendados" a "eventos-likeados-grid"
            // --- FIN CAMBIO --- */}
            <div className="eventos-likeados-grid">
              {/* Renderizado con componente y filtro */}
              {likeadosData.map(evento => (
                <EventoCard key={evento.id} evento={evento} />
              ))}
            </div>
          </div>
        </div>

        {/* --- Barra Lateral Derecha (Desktop) --- */}
        <div className="barra-lateral-derecha">
          {/* Título agregado */}
          <h4 className="titulo-barra-lateral">Lugares</h4>
          {/* Usando lugaresData */}
          {lugaresData.map((item, index) => (
            <Link to="#" key={index} className="elemento-barra-lateral-derecha">
              <img src={item.img} alt={item.alt} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

export default IniciarPrincipal;