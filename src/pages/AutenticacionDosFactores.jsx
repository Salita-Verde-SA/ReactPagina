import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function AutenticacionDosFactores() {
  // Estado para saber si 2FA está activo (vendría de la API)
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);

  const handleToggle2FA = () => {
    // Aquí iría la lógica compleja para activar/desactivar 2FA
    if (is2FAEnabled) {
      // Proceso de desactivación (confirmación, etc.)
      console.log('Desactivando 2FA...');
      setIs2FAEnabled(false); // Simulación
      alert('Autenticación de dos factores desactivada (simulación)');
    } else {
      // Proceso de activación (mostrar QR, pedir código, guardar secreto, etc.)
      console.log('Activando 2FA...');
      // En una app real, esto abriría un modal o iría a otra pantalla
      setIs2FAEnabled(true); // Simulación
       alert('Autenticación de dos factores activada (simulación)');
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