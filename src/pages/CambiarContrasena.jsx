import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../context/ModalContext';

function CambiarContrasena() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [cargando, setCargando] = useState(false);
  const { showModal } = useContext(ModalContext);
  const { cambiarContrasena } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validaciones básicas
    if (!actual || !nueva || !confirmar) {
      showModal('Campos Incompletos', 'Todos los campos son obligatorios.', 'warning');
      return;
    }
    if (nueva !== confirmar) {
      showModal('Error de Confirmación', 'La nueva contraseña y la confirmación no coinciden.', 'error');
      return;
    }
    if (nueva.length < 8) {
      showModal('Contraseña Débil', 'La nueva contraseña debe tener al menos 8 caracteres.', 'warning');
      return;
    }
    if (nueva === actual) {
      showModal('Contraseña Inválida', 'La nueva contraseña no puede ser igual a la actual.', 'warning');
      return;
    }

    setCargando(true);

    try {
      const resultado = await cambiarContrasena(actual, nueva);
      
      if (resultado.exito) {
        showModal('Contraseña Actualizada', resultado.mensaje, 'success');
        setActual('');
        setNueva('');
        setConfirmar('');
      } else {
        showModal('Error al Actualizar', resultado.mensaje, 'error');
      }
    } catch (error) {
      showModal('Error', 'Ocurrió un error al intentar cambiar la contraseña.', 'error');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Cambiar Contraseña</h2>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-group">
            <label htmlFor="actual">Contraseña Actual</label>
            <input
              type="password"
              id="actual"
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              required
              disabled={cargando}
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
              disabled={cargando}
              minLength={8}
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
              disabled={cargando}
              minLength={8}
            />
          </div>

          <button type="submit" className="button primary" disabled={cargando}>
            {cargando ? 'Actualizando...' : 'Actualizar Contraseña'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CambiarContrasena;