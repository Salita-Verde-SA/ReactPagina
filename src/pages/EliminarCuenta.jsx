import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../context/ModalContext';

function EliminarCuenta() {
  const [confirmacion, setConfirmacion] = useState('');
  const [cargando, setCargando] = useState(false);
  const { showModal } = useContext(ModalContext);
  const { deshabilitarCuenta } = useAuth();
  const navigate = useNavigate();

  const handleDarDeBaja = async () => {
    const palabraClave = 'dar de baja';
    
    if (confirmacion.toLowerCase() !== palabraClave) {
      showModal(
        'Confirmación Requerida',
        `Por favor, escribe "${palabraClave}" en el campo para confirmar.`,
        'warning'
      );
      return;
    }

    setCargando(true);
    
    try {
      const resultado = await deshabilitarCuenta();
      
      if (resultado.exito) {
        showModal(
          'Cuenta Deshabilitada',
          'Tu cuenta ha sido dada de baja. Para reactivarla, contacta a rumbleempresa@gmail.com',
          'success',
          () => navigate('/login')
        );
      } else {
        showModal('Error', resultado.mensaje, 'error');
      }
    } catch (error) {
      showModal('Error', 'Ocurrió un error al procesar tu solicitud', 'error');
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

        <h2>Dar de baja mi cuenta</h2>

        <div className="warning-box">
          <p>
            <strong>¡Atención!</strong> Esta acción deshabilitará tu cuenta temporalmente.
            No podrás iniciar sesión hasta que contactes a nuestro equipo de soporte
            en <strong>rumbleempresa@gmail.com</strong> para reactivarla.
          </p>
          <p style={{ marginTop: '10px' }}>
            Tu perfil, historial de compras y entradas guardadas se mantendrán intactos,
            pero tu cuenta no será accesible.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="confirmacion">
            Para confirmar, escribe "<strong>dar de baja</strong>" en el campo:
          </label>
          <input
            type="text"
            id="confirmacion"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            placeholder="dar de baja"
            disabled={cargando}
          />
        </div>

        <button
          onClick={handleDarDeBaja}
          className="button danger"
          disabled={cargando}
        >
          {cargando ? 'Procesando...' : 'Dar de Baja Mi Cuenta'}
        </button>
      </div>
    </div>
  );
}

export default EliminarCuenta;