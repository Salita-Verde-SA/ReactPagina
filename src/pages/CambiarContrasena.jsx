import React, { useState, useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../App'; // Importa el contexto

function CambiarContrasena() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  // const [error, setError] = useState(''); // Ya no usamos estado local para error/success
  // const [success, setSuccess] = useState('');
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto

  const handleSubmit = (e) => {
    e.preventDefault();
    // setError(''); // Limpiar errores/éxitos previos no es necesario con el modal
    // setSuccess('');

    // Validaciones básicas
    if (!actual || !nueva || !confirmar) {
      showModal('Campos Incompletos', 'Todos los campos son obligatorios.', 'warning');
      return;
    }
    if (nueva !== confirmar) {
      showModal('Error de Confirmación', 'La nueva contraseña y la confirmación no coinciden.', 'error');
      return;
    }
    if (nueva.length < 8) { // Ejemplo de validación de longitud
      showModal('Contraseña Débil', 'La nueva contraseña debe tener al menos 8 caracteres.', 'warning');
      return;
    }
    if (nueva === actual) { // Validacion adicional
        showModal('Contraseña Inválida', 'La nueva contraseña no puede ser igual a la actual.', 'warning');
        return;
    }

    // Aquí iría la lógica para llamar a la API y cambiar la contraseña
    console.log('Cambiando contraseña...');
    // Simulación de éxito
    showModal('Contraseña Actualizada', 'Tu contraseña ha sido actualizada correctamente.', 'success');
    setActual('');
    setNueva('');
    setConfirmar('');
    // En un caso real, manejarías errores de la API (ej: contraseña actual incorrecta)
    // Ejemplo de manejo de error API:
    // fetch('/api/change-password', { ... })
    //   .then(response => {
    //     if (!response.ok) { throw new Error('Contraseña actual incorrecta'); }
    //     return response.json();
    //   })
    //   .then(data => {
    //     showModal('Contraseña Actualizada', '...', 'success');
    //     // Limpiar campos...
    //   })
    //   .catch(error => {
    //     showModal('Error al Actualizar', error.message || 'Ocurrió un error al intentar cambiar la contraseña.', 'error');
    //   });
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Cambiar Contraseña</h2>

        <form onSubmit={handleSubmit} className="settings-form">
          {/* Ya no mostramos mensajes de error/éxito aquí */}
          {/* {error && <p className="error-message">{error}</p>} */}
          {/* {success && <p className="success-message">{success}</p>} */}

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