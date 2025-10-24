import React from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function PoliticaPrivacidad() {
  // URL de tu política de privacidad
  const politicaUrl = "/ruta/a/tu/politica-de-privacidad.html"; // O una URL externa completa

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Política de Privacidad</h2>

        <p>Consulta nuestra política de privacidad para entender cómo manejamos tus datos.</p>

        {/* Enlace externo (target="_blank" abre en nueva pestaña) */}
        <a
          href={politicaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="external-link"
        >
          Leer la Política de Privacidad <i className="bi bi-box-arrow-up-right"></i>
        </a>

        {/* Alternativa si es una ruta interna */}
        {/* <Link to="/politica-privacidad-contenido" className="button secondary">
           Leer la Política de Privacidad
        </Link> */}
      </div>
    </div>
  );
}

export default PoliticaPrivacidad;