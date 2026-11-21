import React from 'react';
import { Link } from 'react-router-dom';
import '../css/paginas/notFound.css'; // Sigue usando el mismo nombre de archivo CSS

function NotFound() {
  return (
    <div className="not-found-container">
      <div className="not-found-content">
        {/* Icono añadido, usando Bootstrap Icons */}
        <i className="bi bi-compass-fill not-found-icon"></i> 
        
        <h1 className="not-found-title">404</h1>
        <h2 className="not-found-subtitle">Página no encontrada</h2>
        <p className="not-found-message">
          Lo sentimos, la página que buscas no existe, ha sido eliminada
          o te has perdido en el universo.
        </p>
        <Link to="/" className="not-found-button">
          <i className="bi bi-house-door-fill"></i> Volver al inicio
        </Link>
      </div>
    </div>
  );
}

export default NotFound;