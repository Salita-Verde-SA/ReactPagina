import React from 'react';
import { Link } from 'react-router-dom';
// Importamos el CSS de PoliticaPrivacidad para reutilizar todos sus estilos
import '../css/ProfileUser/PoliticaPrivacidad.css';
// También puedes necesitar settingsUser.css si PoliticaPrivacidad.css no lo importa
import '../css/ProfileUser/settingsUser.css';

function QuienesSomos() {
  return (
    // Usamos las mismas clases de layout que PoliticaPrivacidadContenido.jsx
    <div className="contenedor-principal-fondo politica-page">
      <div className="politica-container">

        {/* Puedes cambiar este enlace para que vuelva al Inicio (/) o a Configuración (/configuracion) */}
        <Link to="/" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver al Inicio
        </Link>

        <h1>Quiénes Somos</h1>
        <p className="fecha-actualizacion">Conoce más sobre RUMBLE</p>

        <section className="politica-section">
          <h2>Bienvenidos a RUMBLE</h2>
          <p>
            Somos <strong>RUMBLE</strong>, tu plataforma centralizada para descubrir y adquirir entradas
            para los mejores eventos. Nuestra misión es simple: conectar a las personas con
            las experiencias que aman, de la forma más fácil y segura posible.
          </p>
        </section>

        <section className="politica-section">
          <h2>¿Qué Hacemos?</h2>
          <p>
            Nos dedicamos a la venta de tickets para todo tipo de eventos.
            Creemos que cada salida es una oportunidad para crear recuerdos inolvidables,
            y queremos ser el puente para que eso suceda. En nuestra plataforma encontrarás:
          </p>
          <ul>
            {/* Usamos iconos de Bootstrap (bi) que veo en tus otros archivos */}
            <li><i className="bi bi-music-note-beamed"></i> Conciertos y Festivales</li>
            <li><i className="bi bi-building"></i> Entradas a Boliches y Bares</li>
            <li><i className="bi bi-mask"></i> Obras de Teatro y Eventos Culturales</li>
            <li><i className="bi bi-mic-fill"></i> Shows de Stand Up</li>
            <li><i className="bi bi-cup-straw"></i> Ferias, Degustaciones y mucho más.</li>
          </ul>
        </section>

        <section className="politica-section">
          <h2>Nuestro Enfoque: Mendoza</h2>
          <p>
            Actualmente, RUMBLE opera <strong>exclusivamente en la provincia de Mendoza</strong>.
            Somos un equipo local apasionado por la vibrante escena de eventos de nuestra región.
            Al centrarnos solo en Mendoza, garantizamos un catálogo curado y relevante,
            ofreciendo tanto a locales como a turistas acceso a las mejores experiencias
            que nuestra provincia tiene para ofrecer.
          </p>
        </section>
        
        <section className="politica-section">
          <h2>Únete a la Experiencia</h2>
          <p>
            Explora los eventos, descubre nuevos artistas y lugares, y prepárate para
            vivir Mendoza al máximo. Gracias por confiar en RUMBLE.
          </p>
        </section>

        <Link to="/" className="back-link bottom-link">
          <i className="bi bi-arrow-left"></i> Volver al Inicio
        </Link>
      </div>
    </div>
  );
}

export default QuienesSomos;