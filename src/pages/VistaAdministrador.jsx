import React, { useEffect } from 'react';

// 1. Importar los estilos CSS locales
import '../css/AdminDeveloper/vistaAdmin.css';
import '../css/variables-globales.css';


// 2. NOTA: Los enlaces a fuentes/iconos externos (Font Awesome, Boxicons) 
// generalmente se colocan en el <head> del archivo public/index.html 
// en una aplicación de React, no aquí.

// 3. NOTA: El script <script src="js/Header/headerAdm.js"></script> 
// probablemente debería ser un componente <Header /> importado.
// import Header from './js/Header/headerAdm';
// Por ahora, solo dejamos la etiqueta <header> vacía.

const VistaAdministrador = () => {

  // 4. Lógica del script movida a useEffect
  useEffect(() => {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.seccion');

    const handleNavClick = (e) => {
      e.preventDefault();
      const clickedLink = e.currentTarget;

      // Quitar 'active' de todos los enlaces
      navLinks.forEach(l => l.classList.remove('active'));
      // Agregar 'active' al enlace clickeado
      clickedLink.classList.add('active');

      // Manejar las secciones
      const sectionId = clickedLink.getAttribute('data-section');
      sections.forEach(s => s.classList.remove('active'));
      
      const activeSection = document.getElementById(sectionId);
      if (activeSection) {
        activeSection.classList.add('active');
      }
    };

    // Agregar los event listeners
    navLinks.forEach(link => {
      link.addEventListener('click', handleNavClick);
    });

    // Función de limpieza para remover los listeners cuando el componente se desmonte
    return () => {
      navLinks.forEach(link => {
        link.removeEventListener('click', handleNavClick);
      });
    };
  }, []); // El array vacío [] asegura que esto se ejecute solo una vez (al montar)

  return (
    // Usamos un Fragment (<>) ya que el <body> no es necesario dentro de un componente
    <>
      <header id="header"></header>

      <div className="panel-principal">
        <aside className="menu-lateral">
          <div className="perfil-admin">
            <img src="img/profile.jpeg" alt="Avatar del Admin" />
            <h3>Admin General</h3>
            <p>Control Total del Sitio</p>
          </div>
          <nav className="navegacion-admin">
            <a href="#panel-control" className="nav-link active" data-section="panel-control">
              <i className="fas fa-tachometer-alt"></i>
              <span>Panel de Control</span>
            </a>
            <a href="#graficos" className="nav-link" data-section="graficos">
              <i className="fas fa-chart-line"></i>
              <span>Estadísticas</span>
            </a>
            <a href="#usuarios" className="nav-link" data-section="usuarios">
              <i className="fas fa-users-cog"></i>
              <span>Gestionar Usuarios</span>
            </a>
            <a href="#configuracion" className="nav-link" data-section="configuracion">
              <i className="fas fa-sliders-h"></i>
              <span>Configuración</span>
            </a>
          </nav>
          <div className="footer-menu">
            <a href="iniciar2-0.html" className="volver-al-sitio">
              <i className="fas fa-sign-out-alt"></i>
              <span>Volver al Sitio</span>
            </a>
          </div>
        </aside>

        <main className="contenido-admin">
          <section id="panel-control" className="seccion active">
            <div className="encabezado-seccion">
              <h1><i className="fas fa-calendar-alt"></i> Gestión de Eventos</h1>
            </div>
            
            <div className="contenedor-formulario">
              <h2><i className="fas fa-plus-circle"></i> Agregar Nuevo Evento</h2>
              <form id="formulario-agregar-evento">
                <div className="grilla-formulario">
                  <input type="text" name="nombre-evento" placeholder="Nombre del Evento" required />
                  <input type="date" name="fecha-evento" required />
                  <input type="text" name="lugar-evento" placeholder="Lugar del Evento" required />
                  <select name="categoria-evento" required>
                    <option value="">Selecciona una categoría</option>
                    <option value="concierto">Concierto</option>
                    <option value="stand-up">Stand Up</option>
                    <option value="teatro">Obra de Teatro</option>
                    <option value="festival">Festival</option>
                    <option value="bar">Bar</option>
                    <option value="boliche">Boliche</option>
                  </select>
                  <textarea name="descripcion-evento" rows="3" placeholder="Descripción breve del evento..."></textarea>
                  <input type="text" name="imagen-evento" placeholder="URL del Póster del Evento" required />
                </div>
                <button type="submit" className="boton-primario"><i className="fas fa-plus"></i> Agregar Evento</button>
              </form>
            </div>

            <div className="tabla-container">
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
                    <td className="acciones">
                      <button className="boton-editar"><i className="fas fa-pencil-alt"></i></button>
                      <button className="boton-eliminar"><i className="fas fa-trash-alt"></i></button>
                    </td>
                  </tr>
                  <tr>
                    <td><img src="img/img-eventos/image 26.png" alt="Poster Freud" /></td>
                    <td>La Sesión de Freud</td>
                    <td>2025-09-01</td>
                    <td>Obra de Teatro</td>
                    <td className="acciones">
                      <button className="boton-editar"><i className="fas fa-pencil-alt"></i></button>
                      <button className="boton-eliminar"><i className="fas fa-trash-alt"></i></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="graficos" className="seccion">
            <div className="encabezado-seccion">
              <h1><i className="fas fa-chart-line"></i> Estadísticas Generales</h1>
            </div>
             <div className="grid-estadisticas">
              <div className="tarjeta-estadistica">
                <div className="icono-tarjeta" style={{ backgroundColor: '#2a9d8f' }}><i className="fas fa-calendar-check"></i></div>
                <div className="info-tarjeta"><span className="valor">127</span><span className="descripcion">Eventos Totales</span></div>
              </div>
              <div className="tarjeta-estadistica">
                <div className="icono-tarjeta" style={{ backgroundColor: '#e76f51' }}><i className="fas fa-users"></i></div>
                <div className="info-tarjeta"><span className="valor">3,456</span><span className="descripcion">Usuarios Registrados</span></div>
              </div>
              <div className="tarjeta-estadistica">
                <div className="icono-tarjeta" style={{ backgroundColor: '#f4a261' }}><i className="fas fa-building"></i></div>
                <div className="info-tarjeta"><span className="valor">42</span><span className="descripcion">Boliches Asociados</span></div>
              </div>
            </div>
          </section>

          <section id="usuarios" className="seccion">
             <div className="encabezado-seccion">
                <h1><i className="fas fa-users-cog"></i> Gestión de Usuarios</h1>
            </div>
            <div className="tabla-container">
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
                            <td className="acciones">
                                <button className="boton-editar"><i className="fas fa-user-edit"></i></button>
                                <button className="boton-eliminar"><i className="fas fa-user-slash"></i></button>
                            </td>
                        </tr>
                        <tr>
                            <td>#002</td>
                            <td>María González</td>
                            <td>maria@example.com</td>
                            <td>Usuario</td>
                            <td className="acciones">
                                <button className="boton-editar"><i className="fas fa-user-edit"></i></button>
                                <button className="boton-eliminar"><i className="fas fa-user-slash"></i></button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
          </section>

          <section id="configuracion" className="seccion">
            <div className="encabezado-seccion">
                <h1><i className="fas fa-sliders-h"></i> Configuración General</h1>
            </div>
            <div className="contenedor-formulario">
                 <form>
                    <div className="grilla-formulario">
                        <input type="text" defaultValue="EventosMendoza" placeholder="Nombre del sitio" />
                        <input type="email" defaultValue="contacto@eventos.com" placeholder="Email de Contacto" />
                        <textarea rows="3" placeholder="Descripción del Sitio..." defaultValue="Tu plataforma de eventos en Mendoza"></textarea>
                    </div>
                    <button type="submit" className="boton-primario"><i className="fas fa-save"></i> Guardar Cambios</button>
                </form>
            </div>
          </section>
        </main>
      </div>
    </>
  );
};

export default VistaAdministrador;