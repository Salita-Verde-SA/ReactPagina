import React, { useState } from 'react';

// Asegúrate de que la ruta de importación coincida con el nuevo nombre del CSS
import '../css/AdminDeveloper/VistaAdmBoli.css';
// import './css/variables-globales.css';
// import './css/Header/headerAdminDeveloper.css';
// import './css/Footer/footer.css';

// import Header from './js/Header/headerAdm';
// import Footer from './js/Footer/footer';

function VistaAdminBoliche() {
  // Estado para manejar la sección activa
  const [seccionActiva, setSeccionActiva] = useState('estadisticas');

  // --- Estados para controlar los inputs del formulario de configuración ---
  const [nombreBoliche, setNombreBoliche] = useState('Nikki Club');
  const [descripcionBoliche, setDescripcionBoliche] = useState(
    'El mejor boliche de Mendoza.'
  );
  const [direccionBoliche, setDireccionBoliche] = useState(
    'Av. San Martín 1234, Mendoza'
  );
  const [emailContacto, setEmailContacto] = useState('contacto@nikkiclub.com');
  const [telefonoContacto, setTelefonoContacto] = useState('+54 261 456-7890');
  const [emailAdmin, setEmailAdmin] = useState('admin@nikkiclub.com');
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  // --- Fin de los estados ---

  // Manejador de clics para la navegación
  const handleNavClick = (seccion) => {
    setSeccionActiva(seccion);
  };

  // --- Función para manejar el envío del formulario de configuración ---
  const handleConfigSubmit = (e) => {
    e.preventDefault();
    console.log('Formulario de configuración enviado con los siguientes datos:');
    console.log({
      nombreBoliche,
      descripcionBoliche,
      direccionBoliche,
      emailContacto,
      telefonoContacto,
      emailAdmin,
    });
    alert('¡Configuración guardada!');
  };
  // --- Fin de la función ---

  return (
    <>
      {/* BLOQUE principal: admin-panel */}
      <div className="admin-panel">
        
        {/* ELEMENTO: admin-panel__sidebar */}
        <div className="admin-panel__sidebar">
          
          {/* ELEMENTO: admin-panel__profile */}
          <div className="admin-panel__profile">
            <img
              src="https://placehold.co/100x100/2a2a2a/ffffff?text=Logo"
              alt="Logo del Boliche"
              style={{ borderRadius: '50%', width: '80px', height: '80px' }}
            />
            <h3>{nombreBoliche}</h3>
            <p>{direccionBoliche}</p>
          </div>
          
          {/* ELEMENTO: admin-panel__nav */}
          <nav className="admin-panel__nav">
            <a
              href="#"
              className={`admin-panel__nav-link ${
                seccionActiva === 'estadisticas' ? 'admin-panel__nav-link--active' : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('estadisticas');
              }}
            >
              <i className="fas fa-chart-line"></i>
              <span>Estadísticas</span>
            </a>
            <a
              href="#"
              className={`admin-panel__nav-link ${
                seccionActiva === 'eventos' ? 'admin-panel__nav-link--active' : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('eventos');
              }}
            >
              <i className="fas fa-calendar-alt"></i>
              <span>Gestionar Eventos</span>
            </a>
            <a
              href="#"
              className={`admin-panel__nav-link ${
                seccionActiva === 'configuracion' ? 'admin-panel__nav-link--active' : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('configuracion');
              }}
            >
              <i className="fas fa-cog"></i>
              <span>Configuración</span>
            </a>
          </nav>

          {/* ELEMENTO: admin-panel__sidebar-footer */}
          <div className="admin-panel__sidebar-footer">
            <a href="#" className="admin-panel__return-link">
              <i className="fas fa-sign-out-alt"></i>
              <span>Volver al Sitio</span>
            </a>
          </div>
        </div>

        {/* ELEMENTO: admin-panel__content */}
        <div className="admin-panel__content">
          
          {/* Sección de Estadísticas */}
          <section
            id="section-stats" // ID cambiado
            className={`admin-panel__section ${
              seccionActiva === 'estadisticas' ? 'admin-panel__section--active' : ''
            }`}
          >
            <div className="admin-panel__header">
              <h1>
                <i className="fas fa-chart-line"></i> Resumen de Estadísticas
              </h1>
              <select className="admin-panel__filter-select">
                <option>Últimos 30 días</option>
                <option>Últimos 3 meses</option>
                <option>Todo el año</option>
              </select>
            </div>
            <div className="admin-panel__stats-grid">
              <div className="admin-panel__stat-card">
                <div
                  className="admin-panel__stat-card-icon"
                  style={{ backgroundColor: '#2a9d8f' }}
                >
                  <i className="fas fa-ticket-alt"></i>
                </div>
                <div className="admin-panel__stat-card-info">
                  <span className="admin-panel__stat-card-value">1,250</span>
                  <span className="admin-panel__stat-card-label">Tickets Vendidos</span>
                </div>
              </div>
              <div className="admin-panel__stat-card">
                <div
                  className="admin-panel__stat-card-icon"
                  style={{ backgroundColor: '#e76f51' }}
                >
                  <i className="fas fa-dollar-sign"></i>
                </div>
                <div className="admin-panel__stat-card-info">
                  <span className="admin-panel__stat-card-value">$ 5,800,000</span>
                  <span className="admin-panel__stat-card-label">Ingresos Generados</span>
                </div>
              </div>
              <div className="admin-panel__stat-card">
                <div
                  className="admin-panel__stat-card-icon"
                  style={{ backgroundColor: '#f4a261' }}
                >
                  <i className="fas fa-users"></i>
                </div>
                <div className="admin-panel__stat-card-info">
                  <span className="admin-panel__stat-card-value">85%</span>
                  <span className="admin-panel__stat-card-label">Ocupación Promedio</span>
                </div>
              </div>
            </div>
            <div className="admin-panel__chart-container">
              <h2>
                <i className="fas fa-chart-bar"></i> Rendimiento de Ventas
              </h2>
              <img
                src="https://placehold.co/600x300/333333/ffffff?text=Gráfico+de+Ventas"
                alt="Gráfico de ventas"
                style={{
                  width: '100%',
                  maxWidth: '600px',
                  marginTop: '15px',
                  borderRadius: '8px',
                }}
              />
            </div>
          </section>

          {/* Sección de Eventos */}
          <section
            id="section-events" // ID cambiado
            className={`admin-panel__section ${
              seccionActiva === 'eventos' ? 'admin-panel__section--active' : ''
            }`}
          >
            <div className="admin-panel__header">
              <h1>
                <i className="fas fa-calendar-alt"></i> Tus Eventos
              </h1>
              <button className="admin-panel__btn admin-panel__btn--primary">
                <i className="fas fa-plus"></i> Crear Nuevo Evento
              </button>
            </div>
            <div className="admin-panel__table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Evento</th>
                    <th>Fecha</th>
                    <th>Tickets Vendidos</th>
                    <th>Ingresos</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Fiesta Electrónica Vol. 5</td>
                    <td>18 Oct, 2025</td>
                    <td>350 / 400</td>
                    <td>$ 1,750,000</td>
                    <td className="admin-panel__table-actions">
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>Noche de Reggaetón Clásico</td>
                    <td>25 Oct, 2025</td>
                    <td>280 / 350</td>
                    <td>$ 1,120,000</td>
                    <td className="admin-panel__table-actions">
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>After Office Live Session</td>
                    <td>31 Oct, 2025</td>
                    <td>150 / 200</td>
                    <td>$ 900,000</td>
                    <td className="admin-panel__table-actions">
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Sección de Configuración */}
          <section
            id="section-config" // ID cambiado
            className={`admin-panel__section ${
              seccionActiva === 'configuracion' ? 'admin-panel__section--active' : ''
            }`}
          >
            <div className="admin-panel__header">
              <h1>
                <i className="fas fa-cog"></i> Configuración de la Cuenta
              </h1>
            </div>

            <form className="admin-panel__form" onSubmit={handleConfigSubmit}>
              <div className="admin-panel__form-section">
                <h2>Perfil del Boliche</h2>

                <div className="admin-panel__form-group">
                  <label htmlFor="config-club-name">Nombre del Boliche</label>
                  <input
                    type="text"
                    id="config-club-name" // ID cambiado
                    value={nombreBoliche}
                    onChange={(e) => setNombreBoliche(e.target.value)}
                  />
                </div>

                <div className="admin-panel__form-group">
                  <label htmlFor="config-club-description">Descripción Breve</label>
                  <textarea
                    id="config-club-description" // ID cambiado
                    value={descripcionBoliche}
                    onChange={(e) => setDescripcionBoliche(e.target.value)}
                  ></textarea>
                </div>

                <div className="admin-panel__form-group">
                  <label htmlFor="config-club-address">Dirección</label>
                  <input
                    type="text"
                    id="config-club-address" // ID cambiado
                    value={direccionBoliche}
                    onChange={(e) => setDireccionBoliche(e.target.value)}
                  />
                </div>

                <div className="admin-panel__form-group">
                  <label htmlFor="config-club-logo">Logo del Boliche</label>
                  <input type="file" id="config-club-logo" /> {/* ID cambiado */}
                </div>
              </div>

              <div className="admin-panel__form-section">
                <h2>Información de Contacto</h2>
                <div className="admin-panel__form-group">
                  <label htmlFor="config-contact-email">
                    Email de Contacto (público)
                  </label>
                  <input
                    type="email"
                    id="config-contact-email" // ID cambiado
                    value={emailContacto}
                    onChange={(e) => setEmailContacto(e.target.value)}
                  />
                </div>
                <div className="admin-panel__form-group">
                  <label htmlFor="config-contact-phone">Teléfono de Contacto</label>
                  <input
                    type="tel"
                    id="config-contact-phone" // ID cambiado
                    value={telefonoContacto}
                    onChange={(e) => setTelefonoContacto(e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-panel__form-section">
                <h2>Seguridad de la Cuenta</h2>
                <div className="admin-panel__form-group">
                  <label htmlFor="config-admin-email">Email de Administrador</label>
                  <input
                    type="email"
                    id="config-admin-email" // ID cambiado
                    value={emailAdmin}
                    onChange={(e) => setEmailAdmin(e.target.value)}
                  />
                </div>
                <div className="admin-panel__form-group">
                  <label htmlFor="config-admin-pass-current">Contraseña Actual</label>
                  <input
                    type="password"
                    id="config-admin-pass-current" // ID cambiado
                    value={passwordActual}
                    onChange={(e) => setPasswordActual(e.target.value)}
                    placeholder="Deja en blanco para no cambiar"
                  />
                </div>
                <div className="admin-panel__form-group">
                  <label htmlFor="config-admin-pass-new">Nueva Contraseña</label>
                  <input
                    type="password"
                    id="config-admin-pass-new" // ID cambiado
                    value={passwordNueva}
                    onChange={(e) => setPasswordNueva(e.target.value)}
                    placeholder="Deja en blanco para no cambiar"
                  />
                </div>
              </div>

              <div className="admin-panel__form-actions">
                <button type="submit" className="admin-panel__btn admin-panel__btn--primary">
                  <i className="fas fa-save"></i> Guardar Cambios
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* <Footer /> */}
      <footer id="footer"></footer>
    </>
  );
}

export default VistaAdminBoliche;
