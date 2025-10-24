import React from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';

function DispositivosConectados() {
  // Ejemplo de dispositivos (vendría de una API)
  const dispositivos = [
    { id: 'dev1', tipo: 'Navegador', nombre: 'Chrome en Windows', ubicacion: 'Mendoza, AR', ultimoAcceso: 'Ahora', actual: true },
    { id: 'dev2', tipo: 'Móvil', nombre: 'App Android', ubicacion: 'Buenos Aires, AR', ultimoAcceso: 'Ayer', actual: false },
    { id: 'dev3', tipo: 'Navegador', nombre: 'Safari en macOS', ubicacion: 'Desconocida', ultimoAcceso: 'Hace 1 semana', actual: false },
  ];

  const cerrarSesionDispositivo = (id) => {
    // Lógica para cerrar sesión en un dispositivo específico
    alert(`Cerrando sesión en dispositivo ID: ${id} (simulación)`);
  };

   const cerrarTodasLasSesiones = () => {
    // Lógica para cerrar sesión en todos los dispositivos excepto el actual
    alert('Cerrando sesión en todos los demás dispositivos (simulación)');
  };


  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Dispositivos Conectados</h2>
        <p>Aquí puedes ver y administrar los dispositivos donde has iniciado sesión.</p>

        <div className="devices-list">
          {dispositivos.map(disp => (
            <div key={disp.id} className={`device-item ${disp.actual ? 'current-device' : ''}`}>
              <div className="device-icon">
                {/* Icono según tipo */}
                {disp.tipo === 'Navegador' ? <i className="bi bi-display"></i> : <i className="bi bi-phone"></i>}
              </div>
              <div className="device-info">
                <span className="device-name">{disp.nombre} {disp.actual && '(Sesión actual)'}</span>
                <span className="device-details">{disp.ubicacion} • Último acceso: {disp.ultimoAcceso}</span>
              </div>
              {!disp.actual && (
                <button onClick={() => cerrarSesionDispositivo(disp.id)} className="button danger small">Cerrar sesión</button>
              )}
            </div>
          ))}
        </div>

        <button onClick={cerrarTodasLasSesiones} className="button secondary">Cerrar Sesión en Todos los Demás Dispositivos</button>
      </div>
    </div>
  );
}

export default DispositivosConectados;