import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function CambiarContrasena() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validaciones básicas
    if (!actual || !nueva || !confirmar) {
      setError('Todos los campos son obligatorios.');
      return;
    }
    if (nueva !== confirmar) {
      setError('La nueva contraseña y la confirmación no coinciden.');
      return;
    }
    if (nueva.length < 8) { // Ejemplo de validación de longitud
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    // Aquí iría la lógica para llamar a la API y cambiar la contraseña
    console.log('Cambiando contraseña...');
    // Simulación de éxito
    setSuccess('Contraseña actualizada correctamente.');
    setActual('');
    setNueva('');
    setConfirmar('');
    // En un caso real, manejarías errores de la API (ej: contraseña actual incorrecta)
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Cambiar Contraseña</h2>

        <form onSubmit={handleSubmit} className="settings-form">
          {error && <p className="error-message">{error}</p>}
          {success && <p className="success-message">{success}</p>}

          <div className="form-group">
            <label htmlFor="actual">Contraseña Actual</label>
            <input
              type="password"
              id="actual"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="nueva">Nueva Contraseña</label>
            <input
              type="password"
              id="nueva"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              required
            />
          </div>
           <div className="form-group">
            <label htmlFor="confirmar">Confirmar Nueva Contraseña</label>
            <input
              type="password"
              id="confirmar"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="button primary">Actualizar Contraseña</button>
        </form>
      </div>
    </div>
  );
}

export default CambiarContrasena;