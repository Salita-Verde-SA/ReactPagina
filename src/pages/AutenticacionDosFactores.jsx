import React, { useState, useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../context/ModalContext'; // Importa el contexto

function AutenticacionDosFactores() {
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto

  const handleToggle2FA = () => {
    if (is2FAEnabled) {
      console.log('Desactivando 2FA...');
      // En una app real, aquí iría la llamada API para desactivar y luego se mostraría el modal
      setIs2FAEnabled(false); // Simulación
      // Reemplaza alert con showModal
      showModal(
        '2FA Desactivada',
        'La autenticación de dos factores ha sido desactivada.',
        'info'
      );
    } else {
      console.log('Activando 2FA...');
      // En una app real, esto iniciaría el flujo de activación (modal con QR, etc.)
      // Al completar el flujo, se mostraría el modal de éxito
      setIs2FAEnabled(true); // Simulación
      // Reemplaza alert con showModal
      showModal(
        '2FA Activada',
        'La autenticación de dos factores se ha activado correctamente. Escanea el código QR con tu app de autenticación.',
        'success'
      );
    }
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Autenticación de Dos Factores (2FA)</h2>

        {is2FAEnabled ? (
          <div className="status-box enabled">
            <i className="bi bi-shield-lock-fill"></i>
            <p>La autenticación de dos factores está <strong>activada</strong>.</p>
            <p>Recibirás un código en tu aplicación de autenticación o por SMS al iniciar sesión desde un nuevo dispositivo.</p>
            <button onClick={handleToggle2FA} className="button danger">Desactivar 2FA</button>
            {/* Aquí podrías añadir opciones para ver códigos de recuperación */}
          </div>
        ) : (
          <div className="status-box disabled">
             <i className="bi bi-shield-slash"></i>
            <p>La autenticación de dos factores está <strong>desactivada</strong>.</p>
            <p>Actívala para añadir una capa extra de seguridad a tu cuenta.</p>
            <button onClick={handleToggle2FA} className="button primary">Activar 2FA</button>
            {/* Este botón iniciaría el flujo de configuración */}
          </div>
        )}
      </div>
    </div>
  );
}

export default AutenticacionDosFactores;