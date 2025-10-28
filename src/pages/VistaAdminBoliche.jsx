import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../App';

import '../css/AdminDeveloper/VistaAdmBoli.css';

function VistaAdminBoliche() {
  const { showModal } = useContext(ModalContext);
  const [seccionActiva, setSeccionActiva] = useState('estadisticas');

  // Estados para Configuración (sin cambios)
  const [nombreBoliche, setNombreBoliche] = useState('Nikki Club');
  const [descripcionBoliche, setDescripcionBoliche] = useState('El mejor boliche de Mendoza.');
  const [direccionBoliche, setDireccionBoliche] = useState('Av. San Martín 1234, Mendoza');
  const [emailContacto, setEmailContacto] = useState('contacto@nikkiclub.com');
  const [telefonoContacto, setTelefonoContacto] = useState('+54 261 456-7890');
  const [emailAdmin, setEmailAdmin] = useState('admin@nikkiclub.com');
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');


  // Manejador de navegación (sin cambios)
  const handleNavClick = (seccion) => setSeccionActiva(seccion);

  // Submit Configuración (sin cambios)
  const handleConfigSubmit = (e) => {
    e.preventDefault();
    // Validaciones...
    if (passwordActual && !passwordNueva) { showModal('Contraseña Nueva Requerida', 'Ingresa la nueva contraseña.', 'warning'); return; }
    if (!passwordActual && passwordNueva) { showModal('Contraseña Actual Requerida', 'Ingresa tu contraseña actual.', 'warning'); return; }
    if (passwordActual && passwordNueva && passwordNueva.length < 8) { showModal('Contraseña Débil', 'La nueva contraseña debe tener al menos 8 caracteres.', 'warning'); return; }
    console.log('Guardando configuración...');
    if (passwordActual && passwordNueva) {
        console.log("Cambiando contraseña...");
        setPasswordActual(''); setPasswordNueva('');
    }
    showModal('Configuración Guardada', 'Los cambios han sido guardados.', 'success');
  };

  // Eliminar Evento (sin cambios)
  const handleEliminarEvento = (nombreEvento) => {
      showModal('Confirmar Eliminación', `¿Eliminar "${nombreEvento}"?`, 'warning', () => {
          console.log(`Eliminando: ${nombreEvento}`);
          showModal('Evento Eliminado', `"${nombreEvento}" ha sido eliminado.`, 'info');
      });
  };

  // --- MODIFICADO: Manejador para escanear QR ---
  const handleEscanearQR = async () => { // Convertido a async por si usamos APIs de cámara reales
      let qrDataObtenida = null;
      const isMobile = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 768;

      if (isMobile) {
          // --- Simulación de Cámara en Móvil ---
          // En una app real, aquí iniciarías la cámara usando una librería
          // como 'react-qr-scanner' o la API BarcodeDetector si es compatible.
          // navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })...
          console.log("Simulando apertura de cámara en móvil...");
          qrDataObtenida = prompt("Simulación Cámara Móvil:\n(En una app real se usaría la cámara)\nIngresa los datos del QR:");
          // --- Fin Simulación Cámara ---

      } else {
          // --- Entrada Manual en Escritorio ---
          qrDataObtenida = prompt("Escaner QR Escritorio:\nIngresa el código QR manualmente:");
          // --- Fin Entrada Manual ---
      }

      // Proceso de validación (común para ambos)
      if (!qrDataObtenida) {
          showModal('Escaneo Cancelado', 'No se obtuvieron datos del QR.', 'info');
          return;
      }

      // Lógica de validación (simulada) - Sin cambios
      console.log(`Validando QR: ${qrDataObtenida}`);
      const esValido = Math.random() > 0.3; // Simula 70% de validez
      const mensaje = esValido
          ? `Entrada válida para ${qrDataObtenida.split('-')[4] || 'Evento X'}. ¡Acceso permitido!`
          : `Entrada inválida o ya utilizada. Código: ${qrDataObtenida}`;
      const tipoModal = esValido ? 'success' : 'error';

      showModal(esValido ? 'Acceso Permitido' : 'Acceso Denegado', mensaje, tipoModal);
  };


  return (
    <div className="admin-panel">
      {/* Sidebar */}
      <div className="admin-panel__sidebar">
        {/* Profile */}
        <div className="admin-panel__profile">
             <img src="https://placehold.co/100x100/2a2a2a/ffffff?text=Logo" alt="Logo" style={{ borderRadius: '50%', width: '80px', height: '80px' }} />
             <h3>{nombreBoliche}</h3>
             <p>{direccionBoliche}</p>
        </div>
        {/* Nav */}
        <nav className="admin-panel__nav">
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'estadisticas' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('estadisticas'); }}> <i className="fas fa-chart-line"></i> <span>Estadísticas</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'eventos' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('eventos'); }}> <i className="fas fa-calendar-alt"></i> <span>Gestionar Eventos</span> </a>
          {/* Enlace Escanear */}
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'escanear' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('escanear'); }}> <i className="fas fa-qrcode"></i> <span>Escanear Entradas</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'configuracion' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('configuracion'); }}> <i className="fas fa-cog"></i> <span>Configuración</span> </a>
        </nav>
        {/* Footer */}
        <div className="admin-panel__sidebar-footer">
           <Link to="/" className="admin-panel__return-link"> <i className="fas fa-sign-out-alt"></i> <span>Volver al Sitio</span> </Link>
        </div>
      </div>

      {/* Content */}
      <div className="admin-panel__content">
        {/* Sección Estadísticas */}
        <section id="section-stats" className={`admin-panel__section ${seccionActiva === 'estadisticas' ? 'admin-panel__section--active' : ''}`}>
           <div className="admin-panel__header">
              <h1><i className="fas fa-chart-line"></i> Resumen de Estadísticas</h1>
              <select className="admin-panel__filter-select"> <option>Últimos 30 días</option> <option>Últimos 3 meses</option> <option>Todo el año</option> </select>
            </div>
            <div className="admin-panel__stats-grid">
               <div className="admin-panel__stat-card"> <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#2a9d8f' }}> <i className="fas fa-ticket-alt"></i> </div> <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">1,250</span> <span className="admin-panel__stat-card-label">Tickets Vendidos</span> </div> </div>
               <div className="admin-panel__stat-card"> <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#e76f51' }}> <i className="fas fa-dollar-sign"></i> </div> <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">$ 5,8M</span> <span className="admin-panel__stat-card-label">Ingresos</span> </div> </div>
               <div className="admin-panel__stat-card"> <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#f4a261' }}> <i className="fas fa-users"></i> </div> <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">85%</span> <span className="admin-panel__stat-card-label">Ocupación Prom.</span> </div> </div>
            </div>
            <div className="admin-panel__chart-container">
              <h2><i className="fas fa-chart-bar"></i> Rendimiento de Ventas</h2>
              <img src="https://placehold.co/600x300/333333/ffffff?text=Gráfico+de+Ventas" alt="Gráfico" style={{ width: '100%', maxWidth: '600px', marginTop: '15px', borderRadius: '8px' }} />
            </div>
        </section>

        {/* Sección Eventos */}
        <section id="section-events" className={`admin-panel__section ${seccionActiva === 'eventos' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header">
              <h1> <i className="fas fa-calendar-alt"></i> Tus Eventos </h1>
              <Link to="/crear-evento-boliche" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-plus"></i> Crear Nuevo Evento </Link>
            </div>
            <div className="admin-panel__table-wrapper">
              <table>
                <thead> <tr> <th>Evento</th> <th>Fecha</th> <th>Vendidos</th> <th>Ingresos</th> <th>Acciones</th> </tr> </thead>
                <tbody>
                  <tr> <td>Fiesta Electrónica</td> <td>18 Oct</td> <td>350 / 400</td> <td>$ 1,75M</td> <td className="admin-panel__table-actions"> <Link to="/editar-evento/1" className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit" title="Editar"><i className="fas fa-pencil-alt"></i></Link> <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete" title="Eliminar" onClick={() => handleEliminarEvento('Fiesta Electrónica')} ><i className="fas fa-trash-alt"></i></button> </td> </tr>
                  <tr> <td>Noche Reggaetón</td> <td>25 Oct</td> <td>280 / 350</td> <td>$ 1,12M</td> <td className="admin-panel__table-actions"> <Link to="/editar-evento/2" className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit" title="Editar"><i className="fas fa-pencil-alt"></i></Link> <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete" title="Eliminar" onClick={() => handleEliminarEvento('Noche Reggaetón')}> <i className="fas fa-trash-alt"></i></button> </td> </tr>
                </tbody>
              </table>
            </div>
        </section>

        {/* Sección Escanear Entradas */}
        <section id="section-scan" className={`admin-panel__section ${seccionActiva === 'escanear' ? 'admin-panel__section--active' : ''}`}>
            <div className="admin-panel__header">
              <h1> <i className="fas fa-qrcode"></i> Validar Entradas (Escaner QR) </h1>
            </div>
            <div className="admin-panel__scan-container">
                <p>
                    { /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 768
                        ? "Presiona el botón para usar la cámara y escanear el código QR de la entrada."
                        : "Presiona el botón e ingresa manualmente el código QR de la entrada."
                    }
                </p>
                <button
                    onClick={handleEscanearQR}
                    className="admin-panel__btn admin-panel__btn--primary admin-panel__btn--scan"
                >
                    { /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 768
                       ? <><i className="fas fa-camera"></i> Escanear con Cámara</>
                       : <><i className="fas fa-keyboard"></i> Ingresar Código QR</>
                    }
                </button>
                 <div className="scan-results">
                    {/* Aquí se mostraría el último resultado */}
                 </div>
            </div>
        </section>


        {/* Sección Configuración */}
        <section id="section-config" className={`admin-panel__section ${seccionActiva === 'configuracion' ? 'admin-panel__section--active' : ''}`}>
            <div className="admin-panel__header"> <h1><i className="fas fa-cog"></i> Configuración</h1> </div>
            <form className="admin-panel__form" onSubmit={handleConfigSubmit}>
              {/* Perfil */}
              <div className="admin-panel__form-section"> <h2>Perfil del Boliche</h2>
                <div className="admin-panel__form-group"> <label htmlFor="config-club-name">Nombre</label> <input type="text" id="config-club-name" value={nombreBoliche} onChange={(e) => setNombreBoliche(e.target.value)} /> </div>
                <div className="admin-panel__form-group"> <label htmlFor="config-club-description">Descripción</label> <textarea id="config-club-description" value={descripcionBoliche} onChange={(e) => setDescripcionBoliche(e.target.value)} rows="3"></textarea> </div>
                <div className="admin-panel__form-group"> <label htmlFor="config-club-address">Dirección</label> <input type="text" id="config-club-address" value={direccionBoliche} onChange={(e) => setDireccionBoliche(e.target.value)} /> </div>
                <div className="admin-panel__form-group"> <label htmlFor="config-club-logo">Logo</label> <input type="file" id="config-club-logo" accept="image/*" /> </div>
              </div>
              {/* Contacto */}
              <div className="admin-panel__form-section"> <h2>Contacto</h2>
                 <div className="admin-panel__form-group"> <label htmlFor="config-contact-email">Email Público</label> <input type="email" id="config-contact-email" value={emailContacto} onChange={(e) => setEmailContacto(e.target.value)} /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-contact-phone">Teléfono</label> <input type="tel" id="config-contact-phone" value={telefonoContacto} onChange={(e) => setTelefonoContacto(e.target.value)} /> </div>
              </div>
               {/* Seguridad */}
              <div className="admin-panel__form-section"> <h2>Seguridad</h2>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-email">Email Admin</label> <input type="email" id="config-admin-email" value={emailAdmin} onChange={(e) => setEmailAdmin(e.target.value)} /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-pass-current">Contraseña Actual</label> <input type="password" id="config-admin-pass-current" value={passwordActual} onChange={(e) => setPasswordActual(e.target.value)} placeholder="Dejar en blanco para no cambiar" /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-pass-new">Nueva Contraseña</label> <input type="password" id="config-admin-pass-new" value={passwordNueva} onChange={(e) => setPasswordNueva(e.target.value)} placeholder="Mínimo 8 caracteres" /> </div>
              </div>
              {/* Acciones */}
              <div className="admin-panel__form-actions"> <button type="submit" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-save"></i> Guardar Cambios </button> </div>
            </form>
        </section>
      </div> {/* Fin Content */}
    </div> // Fin Admin Panel
  );
}

export default VistaAdminBoliche;