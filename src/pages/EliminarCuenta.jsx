import React, { useState, useContext } from 'react'; // Importa useContext
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../App'; // Importa el contexto

function EliminarCuenta() {
  const [confirmacion, setConfirmacion] = useState('');
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto

  const handleEliminar = () => {
    if (confirmacion.toLowerCase() === 'eliminar') {
      console.warn('Iniciando proceso de eliminación de cuenta...');
      // Reemplaza alert con showModal
      showModal('Cuenta Eliminada', 'Tu cuenta ha sido eliminada permanentemente (simulación). Serás redirigido.', 'success');
      // Aquí redirigirías al usuario después de un tiempo o al cerrar el modal
      // Ejemplo: setTimeout(() => navigate('/login'), 3000);
    } else {
      // Reemplaza alert con showModal
      showModal('Confirmación Requerida', 'Por favor, escribe "eliminar" en el campo para confirmar la eliminación de tu cuenta.', 'warning');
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