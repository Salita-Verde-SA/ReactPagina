// src/pages/IniciarPrincipal.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../css/Iniciar2-0.css'; // Asegúrate que la ruta del CSS sea correcta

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

// --- Datos estáticos para limpiar el JSX ---
// (Moviendo los enlaces de las barras laterales aquí para hacer el código más legible)

const generosMusicales = [
  { img: '/img/img-eventos/fiesta.jpg', alt: 'Techno', label: 'Techno' },
  { img: '/img/img-eventos/image 1.png', alt: 'Cachengue', label: 'Cachengue' },
  { img: '/img/img-eventos/image 18.png', alt: 'Folklore', label: 'Folklore' },
  { img: '/img/img-eventos/image 24.png', alt: 'Trap', label: 'Trap' },
  { img: '/img/img-eventos/image 24.png', alt: 'Reggaeton', label: 'Reggaeton' },
  { img: '/img/img-eventos/image 24.png', alt: 'Melódico', label: 'Melódico' },
  { img: '/img/img-eventos/image 24.png', alt: 'Rap x Freestyle', label: 'Rap x Freestyle' },
];

const tiposDeEvento = [
  { img: '/img/img-eventos/image 24.png', alt: 'Bares', label: 'Bares' },
  { img: '/img/img-eventos/image 26.png', alt: 'Boliche', label: 'Boliches' },
  { img: '/img/img-eventos/image 27.png', alt: 'Peñas', label: 'Peñas' },
  { img: '/img/img-eventos/image 24.png', alt: 'Festivales', label: 'Festivales De Electrónica' },
  { img: '/img/img-eventos/image 24.png', alt: 'Stand Ups', label: 'Stand Ups' },
  { img: '/img/img-eventos/image 26.png', alt: 'Conciertos', label: 'Conciertos' },
  { img: '/img/img-eventos/image 24.png', alt: 'Obras de Teatro', label: 'Obras de Teatro' },
  { img: '/img/img-eventos/image 1.png', alt: 'Degustaciones', label: 'Degustaciones' },
  { img: '/img/img-eventos/image 15.png', alt: 'Restaurantes', label: 'Restaurantes' },
];

// --- Componente Principal de la Página ---

function IniciarPrincipal() {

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
            Géneros Musicales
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

        {/* Acordeón de Tipos de Evento */}
        <div className="acordeon-contenedor">
          <button
            className={`acordeon-trigger ${openAccordion === 'tipos' ? 'active' : ''}`}
            onClick={() => toggleAccordion('tipos')}
          >
            Tipos de Evento
            <i className="bi bi-chevron-down"></i>
          </button>
          <div
            ref={tiposPanelRef}
            className="acordeon-panel"
            style={getPanelStyle('tipos', tiposPanelRef)}
          >
            <div className="acordeon-contenido">
              {tiposDeEvento.map((item, index) => (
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
          {generosMusicales.map((item, index) => (
            <Link to="#" key={index} className="elemento-barra-lateral">
              <img src={item.img} alt={item.alt} />
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        {/* --- Contenido Principal --- */}
        <div className="contenido-principal">


            <Link to="/vista-previa" className="banner">
              
              <h2>Guaymallén</h2>
                <p>
                  Viernes 22, Agosto
                </p>
              </Link>
   

          <div className="eventos-destacados">
            <div className="tarjeta-recomendado">

              <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
              <div className="informacion">
                <p>Nanutria<br />14/09</p>
              </div>
            </div>
            <div className="tarjeta-recomendado">
              <img src="/img/img-eventos/image 26.png" className="foto-event" alt="" />
              <div className="informacion">
                <p>Freud<br />14/09</p>
              </div>
            </div>
            <div className="tarjeta-recomendado">
              <img src="/img/img-eventos/image 27.png" className="foto-event" alt="" />
              <div className="informacion">
                <p>Talk<br />14/09</p>
              </div>
            </div>
            <div className="tarjeta-recomendado">
              <img src="/img/img-eventos/image 27.png" className="foto-event" alt="" />
              <div className="informacion">
                <p>Talk<br />14/09</p>
              </div>
            </div>
            <div className="tarjeta-recomendado">
              <img src="/img/img-eventos/image 27.png" className="foto-event" alt="" />
              <div className="informacion">
                <p>Talk<br />14/09</p>
              </div>
            </div>
          </div>

          <div className="secciones">
            <h6>Tus eventos favoritos juntos para que puedas disfrutarlos</h6>
            <h2>Recomendados</h2>
            <div className="eventos-recomendados">
              {/* (Omití algunas tarjetas por brevedad, pero la estructura es la misma) */}
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/fiesta.jpg" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 1.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 15.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 15.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 15.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
              </div>
            </div>
          </div>

          <div className="secciones">
            <h6>Ir con amigos lo hace mas inolvidable</h6>
            <h2>Algunos de tus amigos iran...</h2>
            <div className="eventos-recomendados">
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 13.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                {/* Lógica de Amigos (de iniciar2-0.js) convertida a React */}
                <AmigosAsistiran amigos={[
                  { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/𝑰𝑵𝑬𝑫AYBL__°officialЩП_.sos🫟', alt: 'Amigo 5' },
                  { src: '/img/Perfiles/fy.jpg', alt: 'Amigo 4' }
                ]} />
              </div>

              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 15.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Bad Bunny<br />16/09</p>
                </div>
                <AmigosAsistiran amigos={[
                  { src: '/img/Perfiles/botella.jpg', alt: 'Amigo 3' },
                  { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' },
                  { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
                  { src: '/img/Perfiles/cheezzy🧌 on TikTok.jpg', alt: 'Amigo 4' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 4' }
                ]} />
              </div>

              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 13.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <AmigosAsistiran amigos={[
                  { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
                  { src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }
                ]} />
              </div>

              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 13.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <AmigosAsistiran amigos={[
                  { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
                  { src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }
                ]} />
              </div>

              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 13.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <AmigosAsistiran amigos={[
                  { src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
                  { src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
                  { src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 5' },
                  { src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' }
                ]} />
              </div>
            </div>
          </div>

          <div className="secciones">
            <h6>Los eventos que mas les gustan a todos...</h6>
            <h2>Los mas likeados</h2>
            <div className="eventos-recomendados">
              {/* (Omití tarjetas por brevedad) */}
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <div className="Contador-de-likes">
                  <h5><i className="bi bi-heart"></i> 256</h5>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <div className="Contador-de-likes">
                  <h5><i className="bi bi-heart"></i> 223</h5>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <div className="Contador-de-likes">
                  <h5><i className="bi bi-heart"></i> 189</h5>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <div className="Contador-de-likes">
                  <h5><i className="bi bi-heart"></i> 189</h5>
                </div>
              </div>
              <div className="tarjeta-recomendado">
                <img src="/img/img-eventos/image 24.png" className="foto-event" alt="" />
                <div className="informacion">
                  <p>Peña Cordoba<br />14/09</p>
                </div>
                <div className="Contador-de-likes">
                  <h5><i className="bi bi-heart"></i> 189</h5>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* --- Barra Lateral Derecha (Desktop) --- */}
        <div className="barra-lateral-derecha">
          {tiposDeEvento.map((item, index) => (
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