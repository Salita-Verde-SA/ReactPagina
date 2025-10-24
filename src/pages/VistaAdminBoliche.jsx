import React, { useState } from 'react';

// En una app React real, importarías tus CSS aquí,
// pero para esta demo de un solo archivo, se omiten.
import '../css/AdminDeveloper/VistaAdmBoli.css';
// import './css/variables-globales.css';
// import './css/Header/headerAdminDeveloper.css';
// import './css/Footer/footer.css';

// Y tus componentes de Header/Footer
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
    // Aquí iría la lógica para enviar los datos a un backend o API
    console.log('Formulario de configuración enviado con los siguientes datos:');
    console.log({
      nombreBoliche,
      descripcionBoliche,
      direccionBoliche,
      emailContacto,
      telefonoContacto,
      emailAdmin,
      // (No envíes contraseñas a la consola en una app real)
    });
    // ¡NUNCA uses alert() en una app real! Esto es solo para demo.
    // Reemplaza esto con un modal o una notificación no intrusiva.
    alert('¡Configuración guardada!');
  };
  // --- Fin de la función ---

  return (
    <>
      {/* Aquí iría tu componente <Header /> 
        Para que los iconos funcionen, asegúrate de cargar Font Awesome
        en tu index.html principal, por ejemplo:
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css" />
      */}

      <div className="panel-principal">
        <div className="menu-lateral">
          <div className="perfil-boliche">
            {/* Imagen de placeholder para el logo */}
            <img
              src="https://placehold.co/100x100/2a2a2a/ffffff?text=Logo"
              alt="Logo del Boliche"
              style={{ borderRadius: '50%', width: '80px', height: '80px' }}
            />
            <h3>{nombreBoliche}</h3>
            <p>{direccionBoliche}</p>
          </div>
          <nav className="navegacion-admin">
            {/* --- Navegación controlada por React --- */}
            <a
              href="#"
              className={`nav-link ${
                seccionActiva === 'estadisticas' ? 'active' : ''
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
              className={`nav-link ${
                seccionActiva === 'eventos' ? 'active' : ''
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
              className={`nav-link ${
                seccionActiva === 'configuracion' ? 'active' : ''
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
          <div className="footer-menu">
            <a href="#" className="volver-al-sitio">
              <i className="fas fa-sign-out-alt"></i>
              <span>Volver al Sitio</span>
            </a>
          </div>
        </div>

        <div className="contenido-admin">
          {/* --- Secciones controladas por React --- */}
          <section
            id="estadisticas"
            className={`seccion ${
              seccionActiva === 'estadisticas' ? 'active' : ''
            }`}
          >
            <div className="encabezado-seccion">
              <h1>
                <i className="fas fa-chart-line"></i> Resumen de Estadísticas
              </h1>
              <select className="filtro-tiempo">
                <option>Últimos 30 días</option>
                <option>Últimos 3 meses</option>
                <option>Todo el año</option>
              </select>
            </div>
            <div className="grid-estadisticas">
              <div className="tarjeta-estadistica">
                <div
                  className="icono-tarjeta"
                  style={{ backgroundColor: '#2a9d8f' }}
                >
                  <i className="fas fa-ticket-alt"></i>
                </div>
                <div className="info-tarjeta">
                  <span className="valor">1,250</span>
                  <span className="descripcion">Tickets Vendidos</span>
                </div>
              </div>
              <div className="tarjeta-estadistica">
                <div
                  className="icono-tarjeta"
                  style={{ backgroundColor: '#e76f51' }}
                >
                  <i className="fas fa-dollar-sign"></i>
                </div>
                <div className="info-tarjeta">
                  <span className="valor">$ 5,800,000</span>
                  <span className="descripcion">Ingresos Generados</span>
                </div>
              </div>
              <div className="tarjeta-estadistica">
                <div
                  className="icono-tarjeta"
                  style={{ backgroundColor: '#f4a261' }}
                >
                  <i className="fas fa-users"></i>
                </div>
                <div className="info-tarjeta">
                  <span className="valor">85%</span>
                  <span className="descripcion">Ocupación Promedio</span>
                </div>
              </div>
            </div>
            <div className="grafico-container">
              <h2>
                <i className="fas fa-chart-bar"></i> Rendimiento de Ventas
              </h2>
              {/* Imagen de placeholder para el gráfico */}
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

          <section
            id="eventos"
            className={`seccion ${
              seccionActiva === 'eventos' ? 'active' : ''
            }`}
          >
            <div className="encabezado-seccion">
              <h1>
                <i className="fas fa-calendar-alt"></i> Tus Eventos
              </h1>
              <button className="boton-primario">
                <i className="fas fa-plus"></i> Crear Nuevo Evento
              </button>
            </div>
            <div className="tabla-container">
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
                    <td className="acciones">
                      <button className="boton-editar">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="boton-eliminar">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>Noche de Reggaetón Clásico</td>
                    <td>25 Oct, 2025</td>
                    <td>280 / 350</td>
                    <td>$ 1,120,000</td>
                    <td className="acciones">
                      <button className="boton-editar">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="boton-eliminar">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td>After Office Live Session</td>
                    <td>31 Oct, 2025</td>
                    <td>150 / 200</td>
                    <td>$ 900,000</td>
                    <td className="acciones">
                      <button className="boton-editar">
                        <i className="fas fa-pencil-alt"></i>
                      </button>
                      <button className="boton-eliminar">
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* --- Sección de Configuración (COMPLETADA) --- */}
          <section
            id="configuracion"
            className={`seccion ${
              seccionActiva === 'configuracion' ? 'active' : ''
            }`}
          >
            <div className="encabezado-seccion">
              <h1>
                <i className="fas fa-cog"></i> Configuración de la Cuenta
              </h1>
            </div>

            {/* El formulario ahora tiene un 'onSubmit' válido */}
            <form className="form-configuracion" onSubmit={handleConfigSubmit}>
              <div className="form-seccion">
                <h2>Perfil del Boliche</h2>

                <div className="form-grupo">
                  <label htmlFor="nombreBoliche">Nombre del Boliche</label>
                  <input
                    type="text"
                    id="nombreBoliche"
                    value={nombreBoliche}
                    onChange={(e) => setNombreBoliche(e.target.value)}
                  />
                </div>

                <div className="form-grupo">
                  <label htmlFor="descripcionBoliche">Descripción Breve</label>
                  <textarea
                    id="descripcionBoliche"
                    value={descripcionBoliche}
                    onChange={(e) => setDescripcionBoliche(e.target.value)}
                  ></textarea>
                </div>

                <div className="form-grupo">
                  <label htmlFor="direccionBoliche">Dirección</label>
                  <input
                    type="text"
                    id="direccionBoliche"
                    value={direccionBoliche}
                    onChange={(e) => setDireccionBoliche(e.target.value)}
                  />
                </div>

                <div className="form-grupo">
                  <label htmlFor="logoBoliche">Logo del Boliche</label>
                  <input type="file" id="logoBoliche" />
                </div>
              </div>

              <div className="form-seccion">
                <h2>Información de Contacto</h2>
                <div className="form-grupo">
                  <label htmlFor="emailContacto">
                    Email de Contacto (público)
                  </label>
                  <input
                    type="email"
                    id="emailContacto"
                    value={emailContacto}
                    onChange={(e) => setEmailContacto(e.target.value)}
                  />
                </div>
                <div className="form-grupo">
                  <label htmlFor="telefonoContacto">Teléfono de Contacto</label>
                  <input
                    type="tel"
                    id="telefonoContacto"
                    value={telefonoContacto}
                    onChange={(e) => setTelefonoContacto(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-seccion">
                <h2>Seguridad de la Cuenta</h2>
                <div className="form-grupo">
                  <label htmlFor="emailAdmin">Email de Administrador</label>
                  <input
                    type="email"
                    id="emailAdmin"
                    value={emailAdmin}
                    onChange={(e) => setEmailAdmin(e.target.value)}
                  />
                </div>
                <div className="form-grupo">
                  <label htmlFor="passwordActual">Contraseña Actual</label>
                  <input
                    type="password"
                    id="passwordActual"
                    value={passwordActual}
                    // --- ¡CORRECCIÓN! ---
                    // Aquí estaba el typo "taget"
                    onChange={(e) => setPasswordActual(e.target.value)}
                    // --- Fin de la corrección ---
                    placeholder="Deja en blanco para no cambiar"
                  />
                </div>
                <div className="form-grupo">
                  <label htmlFor="passwordNueva">Nueva Contraseña</label>
                  <input
                    type="password"
                    id="passwordNueva"
                    value={passwordNueva}
                    onChange={(e) => setPasswordNueva(e.target.value)}
                    placeholder="Deja en blanco para no cambiar"
                  />
                </div>
              </div>

              <div className="form-acciones">
                <button type="submit" className="boton-primario">
                  <i className="fas fa-save"></i> Guardar Cambios
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {/* Aquí iría tu componente <Footer /> */}
      <footer id="footer"></footer>
    </>
  );
}

export default VistaAdminBoliche;

