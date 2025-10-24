import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function EliminarCuenta() {
  const [confirmacion, setConfirmacion] = useState('');

  const handleEliminar = () => {
    if (confirmacion.toLowerCase() === 'eliminar') {
      // Lógica MUY CUIDADOSA para eliminar la cuenta
      console.warn('Iniciando proceso de eliminación de cuenta...');
      alert('Cuenta eliminada (simulación)');
      // Aquí redirigirías al usuario, por ejemplo, a la página de inicio de sesión
    } else {
      alert('Escribe "eliminar" para confirmar.');
    }
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Eliminar Cuenta</h2>

        <div className="warning-box">
          <p><strong>¡Atención!</strong> Esta acción es irreversible. Perderás permanentemente tu perfil, historial de compras, entradas guardadas y toda la información asociada a tu cuenta.</p>
        </div>

        <div className="form-group">
          <label htmlFor="confirmacion">Para confirmar, escribe "eliminar" en el campo:</label>
          <input
            type="text"
            id="confirmacion"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            placeholder='eliminar'
          />
        </div>

        <button onClick={handleEliminar} className="button danger">Eliminar Mi Cuenta Permanentemente</button>
      </div>
    </div>
  );
}

export default EliminarCuenta;