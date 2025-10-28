import React from 'react';
// Importa Link de react-router-dom
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function PoliticaPrivacidad() {
  // Ya no necesitamos la URL externa

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Política de Privacidad</h2>

        <p>Consulta nuestra política de privacidad para entender cómo manejamos tus datos.</p>

        {/* CAMBIO: Usamos Link para la navegación interna */}
        <Link
          to="/politica-privacidad-contenido" // Ruta al nuevo componente
          className="button secondary" // Reutilizamos estilo de botón si quieres
          style={{ marginTop: '15px' }} // Añade un poco de espacio
        >
           Leer la Política de Privacidad <i className="bi bi-file-text"></i> {/* Icono opcional */}
        </Link>

        {/* El enlace externo se elimina */}
        {/* <a
          href={politicaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="external-link"
        >
          Leer la Política de Privacidad <i className="bi bi-box-arrow-up-right"></i>
        </a> */}

      </div>
    </div>
  );
}

export default PoliticaPrivacidad;