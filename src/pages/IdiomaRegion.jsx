import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function IdiomaRegion() {
  const [idioma, setIdioma] = useState('es'); // 'es', 'en', etc.
  const [region, setRegion] = useState('AR'); // 'AR', 'US', etc.

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Idioma y Región</h2>

        <form className="settings-form">
           <div className="form-group">
            <label htmlFor="idioma">Idioma de la Interfaz</label>
            <select id="idioma" value={idioma} onChange={(e) => setIdioma(e.target.value)}>
              <option value="es">Español</option>
              <option value="en">English</option>
              {/* Añadir más idiomas */}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="region">Región (para eventos locales)</label>
             <select id="region" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="AR">Argentina</option>
              <option value="US">Estados Unidos</option>
              <option value="ES">España</option>
              {/* Añadir más regiones */}
            </select>
          </div>
          <button type="submit" className="button primary">Guardar Cambios</button>
        </form>
      </div>
    </div>
  );
}

export default IdiomaRegion;