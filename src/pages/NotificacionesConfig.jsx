import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function NotificacionesConfig() {
  // Estados para los toggles (ejemplo)
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(true);
  const [eventosNuevos, setEventosNuevos] = useState(true);

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Preferencias de Notificación</h2>

        <div className="settings-options-list">
          <div className="option-item toggle-item">
            <span>Notificaciones por Correo Electrónico</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={emailNotif}
                onChange={() => setEmailNotif(!emailNotif)}
              />
              <span className="slider round"></span>
            </label>
          </div>
          <div className="option-item toggle-item">
            <span>Notificaciones Push (Móvil)</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={pushNotif}
                onChange={() => setPushNotif(!pushNotif)}
              />
              <span className="slider round"></span>
            </label>
          </div>
          <div className="option-item toggle-item">
            <span>Avisarme sobre nuevos eventos cerca</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={eventosNuevos}
                onChange={() => setEventosNuevos(!eventosNuevos)}
              />
              <span className="slider round"></span>
            </label>
          </div>
          {/* Añadir más opciones de notificación */}
        </div>
         {/* Podrías añadir un botón de guardar si los cambios no son instantáneos */}
         {/* <button className="button primary">Guardar Preferencias</button> */}
      </div>
    </div>
  );
}

export default NotificacionesConfig;