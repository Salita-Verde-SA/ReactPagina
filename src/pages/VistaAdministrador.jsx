import React, { useEffect, useState } from 'react'; // Added useState

// 1. Importar los estilos CSS locales con el nuevo nombre si aplica
import '../css/AdminDeveloper/vistaAdmin.css';
import '../css/variables-globales.css';

// Componente VistaAdministrador
const VistaAdministrador = () => {
  // Estado para manejar la sección activa
  const [seccionActiva, setSeccionActiva] = useState('dashboard'); // Default to dashboard

  // Lógica para cambiar secciones movida a useEffect
  useEffect(() => {
    const navLinks = document.querySelectorAll('.general-admin__nav-link');
    const sections = document.querySelectorAll('.general-admin__section');

    const handleNavClick = (e) => {
      e.preventDefault();
      const clickedLink = e.currentTarget;
      const sectionId = clickedLink.getAttribute('data-section');

      // Actualizar estado de React en lugar de manipular clases directamente
      setSeccionActiva(sectionId);
    };

    // Agregar los event listeners
    navLinks.forEach((link) => {
      link.addEventListener('click', handleNavClick);
    });

    // Función de limpieza para remover los listeners
    return () => {
      navLinks.forEach((link) => {
        link.removeEventListener('click', handleNavClick);
      });
    };
  }, []); // El array vacío asegura que esto se ejecute solo una vez

  // Actualizar clases activas basado en el estado
  useEffect(() => {
    const navLinks = document.querySelectorAll('.general-admin__nav-link');
    const sections = document.querySelectorAll('.general-admin__section');

    navLinks.forEach((l) => {
      if (l.getAttribute('data-section') === seccionActiva) {
        l.classList.add('general-admin__nav-link--active');
      } else {
        l.classList.remove('general-admin__nav-link--active');
      }
    });

    sections.forEach((s) => {
      if (s.id === `section-${seccionActiva}`) { // Updated ID reference
        s.classList.add('general-admin__section--active');
      } else {
        s.classList.remove('general-admin__section--active');
      }
    });
  }, [seccionActiva]); // Re-run when seccionActiva changes

  return (
    <>
      {/* <header id="Header"></header> Placeholder for Header component */}

      {/* BLOQUE: general-admin */}
      <div className="general-admin">
        {/* ELEMENTO: general-admin__sidebar */}
        <aside className="general-admin__sidebar">
          {/* ELEMENTO: general-admin__profile */}
          <div className="general-admin__profile">
            <img src="img/profile.jpeg" alt="Avatar del Admin" />
            <h3>Admin General</h3>
            <p>Control Total del Sitio</p>
          </div>
          {/* ELEMENTO: general-admin__nav */}
          <nav className="general-admin__nav">
            {/* ELEMENTO: general-admin__nav-link */}
            {/* Usamos data-section para identificar la sección */}
            <a href="#" className="general-admin__nav-link" data-section="dashboard">
              <i className="fas fa-tachometer-alt"></i>
              <span>Panel de Control</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="stats">
              <i className="fas fa-chart-line"></i>
              <span>Estadísticas</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="users">
              <i className="fas fa-users-cog"></i>
              <span>Gestionar Usuarios</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="settings">
              <i className="fas fa-sliders-h"></i>
              <span>Configuración</span>
            </a>
          </nav>
          {/* ELEMENTO: general-admin__sidebar-footer */}
          <div className="general-admin__sidebar-footer">
            {/* ELEMENTO: general-admin__return-link */}
            <a href="iniciar2-0.html" className="general-admin__return-link">
              <i className="fas fa-sign-out-alt"></i>
              <span>Volver al Sitio</span>
            </a>
          </div>
        </aside>

        {/* ELEMENTO: general-admin__content */}
        <main className="general-admin__content">
          {/* ELEMENTO: general-admin__section (con ID y modificador) */}
          <section id="section-dashboard" className="general-admin__section">
            {/* ELEMENTO: general-admin__header */}
            <div className="general-admin__header">
              <h1><i className="fas fa-calendar-alt"></i> Gestión de Eventos</h1>
            </div>

            {/* ELEMENTO: general-admin__form-container */}
            <div className="general-admin__form-container">
              <h2><i className="fas fa-plus-circle"></i> Agregar Nuevo Evento</h2>
              {/* ELEMENTO: general-admin__form */}
              <form id="form-add-event" className="general-admin__form">
                {/* ELEMENTO: general-admin__form-grid */}
                <div className="general-admin__form-grid">
                  <input type="text" name="event-name" placeholder="Nombre del Evento" required />
                  <input type="date" name="event-date" required />
                  <input type="text" name="event-location" placeholder="Lugar del Evento" required />
                  <select name="event-category" required>
                    <option value="">Selecciona una categoría</option>
                    <option value="concierto">Concierto</option>
                    <option value="stand-up">Stand Up</option>
                    <option value="teatro">Obra de Teatro</option>
                    <option value="festival">Festival</option>
                    <option value="bar">Bar</option>
                    <option value="boliche">Boliche</option>
                  </select>
                  <textarea name="event-description" rows="3" placeholder="Descripción breve del evento..."></textarea>
                  <input type="text" name="event-image-url" placeholder="URL del Póster del Evento" required />
                </div>
                {/* ELEMENTO: general-admin__btn (con modificador) */}
                <button type="submit" className="general-admin__btn general-admin__btn--primary"><i className="fas fa-plus"></i> Agregar Evento</button>
              </form>
            </div>

            {/* ELEMENTO: general-admin__table-wrapper */}
            <div className="general-admin__table-wrapper">
              <h2><i className="fas fa-list-ul"></i> Eventos Existentes</h2>
              <table>
                <thead>
                  <tr>
                    <th>Póster</th>
                    <th>Evento</th>
                    <th>Fecha</th>
                    <th>Categoría</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><img src="img/img-eventos/image 24.png" alt="Poster Nanuti" /></td>
                    <td>Show de Nanuti</td>
                    <td>2025-08-26</td>
                    <td>Stand Up</td>
                    {/* ELEMENTO: general-admin__table-actions */}
                    <td className="general-admin__table-actions">
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--edit"><i className="fas fa-pencil-alt"></i></button>
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--delete"><i className="fas fa-trash-alt"></i></button>
                    </td>
                  </tr>
                  <tr>
                    <td><img src="img/img-eventos/image 26.png" alt="Poster Freud" /></td>
                    <td>La Sesión de Freud</td>
                    <td>2025-09-01</td>
                    <td>Obra de Teatro</td>
                    <td className="general-admin__table-actions">
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--edit"><i className="fas fa-pencil-alt"></i></button>
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--delete"><i className="fas fa-trash-alt"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="section-stats" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-chart-line"></i> Estadísticas Generales</h1>
            </div>
            {/* ELEMENTO: general-admin__stats-grid */}
            <div className="general-admin__stats-grid">
              {/* ELEMENTO: general-admin__stat-card */}
              <div className="general-admin__stat-card">
                <div className="general-admin__stat-card-icon" style={{ backgroundColor: '#2a9d8f' }}><i className="fas fa-calendar-check"></i></div>
                <div className="general-admin__stat-card-info"><span className="general-admin__stat-card-value">127</span><span className="general-admin__stat-card-label">Eventos Totales</span></div>
              </div>
              <div className="general-admin__stat-card">
                <div className="general-admin__stat-card-icon" style={{ backgroundColor: '#e76f51' }}><i className="fas fa-users"></i></div>
                <div className="general-admin__stat-card-info"><span className="general-admin__stat-card-value">3,456</span><span className="general-admin__stat-card-label">Usuarios Registrados</span></div>
              </div>
              <div className="general-admin__stat-card">
                <div className="general-admin__stat-card-icon" style={{ backgroundColor: '#f4a261' }}><i className="fas fa-building"></i></div>
                <div className="general-admin__stat-card-info"><span className="general-admin__stat-card-value">42</span><span className="general-admin__stat-card-label">Boliches Asociados</span></div>
              </div>
            </div>
          </section>

          <section id="section-users" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-users-cog"></i> Gestión de Usuarios</h1>
            </div>
            <div className="general-admin__table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>#001</td>
                    <td>Juan Pérez</td>
                    <td>juan@example.com</td>
                    <td>Administrador</td>
                    <td className="general-admin__table-actions">
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--edit"><i className="fas fa-user-edit"></i></button>
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--delete"><i className="fas fa-user-slash"></i></button>
                    </td>
                  </tr>
                  <tr>
                    <td>#002</td>
                    <td>María González</td>
                    <td>maria@example.com</td>
                    <td>Usuario</td>
                    <td className="general-admin__table-actions">
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--edit"><i className="fas fa-user-edit"></i></button>
                      <button className="general-admin__btn general-admin__btn--icon general-admin__btn--delete"><i className="fas fa-user-slash"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="section-settings" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-sliders-h"></i> Configuración General</h1>
            </div>
            <div className="general-admin__form-container">
              <form id="form-general-settings" className="general-admin__form">
                <div className="general-admin__form-grid">
                  <input type="text" name="site-name" defaultValue="EventosMendoza" placeholder="Nombre del sitio" />
                  <input type="email" name="contact-email" defaultValue="contacto@eventos.com" placeholder="Email de Contacto" />
                  <textarea name="site-description" rows="3" placeholder="Descripción del Sitio..." defaultValue="Tu plataforma de eventos en Mendoza"></textarea>
                </div>
                <button type="submit" className="general-admin__btn general-admin__btn--primary"><i className="fas fa-save"></i> Guardar Cambios</button>
              </form>
            </div>
          </section>
        </main>
      </div>
    </>
  );
};

export default VistaAdministrador;
