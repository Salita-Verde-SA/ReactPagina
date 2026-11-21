import React from 'react';
import { Link } from 'react-router-dom'; // Usamos Link para la navegación interna

// Asegúrate de importar el CSS correspondiente
import '../css/ProfileUser/settingsUser.css'; // Ajusta la ruta si es necesario
// Los CSS de Header y Footer se asume que están en el layout principal

function Configuraciones() {
  return (
    // No incluimos Header ni Footer aquí, asumimos que están en el Layout (App.jsx)
    <>
      {/* Contenido principal */}
      <div className="contenedor-principal-fondo settings-page"> {/* Añadida clase específica */}

        {/* Contenedor principal de opciones */}
        <div className="settings-container">

          

          {/* Sección Cuenta */}
          <section className="settings-section barra-opciones-cuenta">
            <h3>Cuenta</h3>
            <Link to="/editar-perfil" className="elemento-barra-lateral settings-link">
              <span>Editar información personal</span>
              <i className="bi bi-chevron-right"></i>
            </Link>

            {/* <Link to="/notificaciones-config" className="elemento-barra-lateral settings-link">
              <span>Preferencias de notificación</span>
              <i className="bi bi-chevron-right"></i>
            </Link> */}

            {/* <Link to="/idioma-region" className="elemento-barra-lateral settings-link">
              <span>Idioma y región</span>
              <i className="bi bi-chevron-right"></i>
            </Link> */}

            <Link to="/eliminar-cuenta" className="elemento-barra-lateral settings-link danger-link">
              <span>Dar de baja mi cuenta</span>
              <i className="bi bi-chevron-right"></i>
            </Link>
            {/* Puedes añadir más enlaces aquí si es necesario */}
          </section>

          {/* Sección Pagos */}

          <section className="settings-section barra-opciones-pago">
            {/* <h3>Tarjetas y formas de pago</h3> */}
            <h3>Pagos</h3>
            {/* <Link to="/editar-formas-pago" className="elemento-barra-lateral settings-link">
              <span>Administrar formas de pago</span>
              <i className="bi bi-chevron-right"></i>
            </Link> */}
            <Link to="/historial-compras" className="elemento-barra-lateral settings-link">
              <span>Historial de compras</span>
              <i className="bi bi-chevron-right"></i>
            </Link>
          </section>

          {/* Sección Seguridad y Privacidad */}
          <section className="settings-section barra-opciones-seguridadyprivacidad">
            <h3>Seguridad y privacidad</h3>
            <Link to="/cambiar-contrasena" className="elemento-barra-lateral settings-link">
              <span>Cambiar contraseña</span>
              <i className="bi bi-chevron-right"></i>
            </Link>
            {/* <Link to="/autenticacion-dos-factores" className="elemento-barra-lateral settings-link">
              <span>Autenticación de dos factores</span>
              <i className="bi bi-chevron-right"></i>
            </Link> */}
            {/* <Link to="/dispositivos-conectados" className="elemento-barra-lateral settings-link">
              <span>Dispositivos conectados</span>
              <i className="bi bi-chevron-right"></i>
            </Link> */}
            <Link to="/politica-privacidad" className="elemento-barra-lateral settings-link">
              <span>Política de privacidad</span>
              <i className="bi bi-chevron-right"></i>
            </Link>
            {/* Puedes añadir más enlaces aquí si es necesario */}
          </section>

        </div>
      </div>
    </>
  );
}

export default Configuraciones;