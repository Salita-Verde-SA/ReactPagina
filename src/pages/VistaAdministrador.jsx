import { useEffect, useState, useContext, useMemo } from 'react'; // Imports actualizados
import { Link } from 'react-router-dom'; 
import { ModalContext } from '../context/ModalContext'; 

import '../css/AdminDeveloper/VistaAdmin.css';
import '../css/variables-globales.css';

// --- DATOS SIMULADOS (MOVIBLES A ESTADO) ---
const mockSolicitudesPendientes = [
  {
    id: 'admin-1',
    nombreAdmin: 'Eduardo Perez',
    emailAdmin: 'eduardo@fiestas.com',
    dniAdmin: '30.123.456',
    celularAdmin: '261-555-1234',
    nombreOrg: 'Fiestas del Sol',
    cuitOrg: '30-12345678-9',
    rubroOrg: 'Música, Festivales',
    direccionLugar: 'Av. Siempreviva 742, Springfield',
    linkConstanciaAfip: '/ruta/simulada/constancia.jpg', 
    linkComprobanteLugar: '/ruta/simulada/comprobante.pdf'
  },
    {
    id: 'admin-2',
    nombreAdmin: 'Micaela Suarez',
    emailAdmin: 'mica@bares.com',
    dniAdmin: '33.987.654',
    celularAdmin: '261-555-9876',
    nombreOrg: 'Bares Nocturnos S.A.',
    cuitOrg: '30-98765432-1',
    rubroOrg: 'Bares, Coctelería',
    direccionLugar: 'Calle Falsa 123, Ciudad',
    linkConstanciaAfip: '/ruta/simulada/constancia-2.jpg', 
    linkComprobanteLugar: '/ruta/simulada/comprobante-2.pdf'
  },
];

const mockUsuarios = [
  { id: '#001', nombre: 'Juan Pérez', email: 'juan@example.com', rol: 'Administrador', bloqueado: false },
  { id: '#002', nombre: 'María González', email: 'maria@example.com', rol: 'Usuario', bloqueado: false },
  { id: '#003', nombre: 'Carlos Boliche', email: 'carlos@boliche.com', rol: 'Admin Evento', bloqueado: true },
];

const mockLugaresAprobados = [
  {
    id: 'lugar-1',
    nombreAdmin: 'Admin Principal', emailAdmin: 'admin@nikki.com', dniAdmin: '29.111.222', celularAdmin: '261-555-0000',
    nombreOrg: 'Nikki Club', cuitOrg: '30-11223344-5', rubroOrg: 'Boliche',
    direccionLugar: 'Av. San Martín 1234, Mendoza',
    linkConstanciaAfip: '/ruta/simulada/constancia-nikki.jpg', 
    linkComprobanteLugar: '/ruta/simulada/comprobante-nikki.pdf',
    estado: 'Verificado', isPrincipal: true 
  },
  {
    id: 'lugar-2',
    nombreAdmin: 'Admin Geba', emailAdmin: 'admin@geba.com', dniAdmin: '28.222.333', celularAdmin: '11-555-1111',
    nombreOrg: 'Estadio Geba', cuitOrg: '30-44556677-8', rubroOrg: 'Estadio, Conciertos',
    direccionLugar: 'Av. Corrientes 1234, CABA',
    linkConstanciaAfip: '/ruta/simulada/constancia-geba.jpg', 
    linkComprobanteLugar: '/ruta/simulada/comprobante-geba.pdf',
    estado: 'Verificado', isPrincipal: false 
  }
];
// --- FIN DATOS SIMULADOS ---


// Componente VistaAdministrador
const VistaAdministrador = () => {
  const { showModal } = useContext(ModalContext); 
  const [seccionActiva, setSeccionActiva] = useState('dashboard');
  
  const [solicitudes, setSolicitudes] = useState(mockSolicitudesPendientes);
  const [usuarios, setUsuarios] = useState(mockUsuarios);
  const [lugares, setLugares] = useState(mockLugaresAprobados);

  const [busquedaSolicitudes, setBusquedaSolicitudes] = useState('');
  const [busquedaUsuarios, setBusquedaUsuarios] = useState('');
  const [busquedaLugares, setBusquedaLugares] = useState('');

  // Lógica para cambiar secciones (sin cambios)
  useEffect(() => {
    const navLinks = document.querySelectorAll('.general-admin__nav-link');
    const handleNavClick = (e) => {
      e.preventDefault();
      setSeccionActiva(e.currentTarget.getAttribute('data-section'));
    };
    navLinks.forEach((link) => link.addEventListener('click', handleNavClick));
    return () => {
      navLinks.forEach((link) => link.removeEventListener('click', handleNavClick));
    };
  }, []); 

  // Actualizar clases activas basado en el estado (sin cambios)
  useEffect(() => {
    const navLinks = document.querySelectorAll('.general-admin__nav-link');
    const sections = document.querySelectorAll('.general-admin__section');
    navLinks.forEach((l) => {
      l.classList.toggle('general-admin__nav-link--active', l.getAttribute('data-section') === seccionActiva);
    });
    sections.forEach((s) => {
      s.classList.toggle('general-admin__section--active', s.id === `section-${seccionActiva}`);
    });
  }, [seccionActiva]); 

  // --- LÓGICA DE FILTRADO (Sin cambios) ---
  const filteredSolicitudes = useMemo(() => {
    const busqueda = busquedaSolicitudes.toLowerCase();
    if (!busqueda) return solicitudes;
    return solicitudes.filter(s => 
      s.nombreOrg.toLowerCase().includes(busqueda) ||
      s.nombreAdmin.toLowerCase().includes(busqueda) ||
      s.emailAdmin.toLowerCase().includes(busqueda) ||
      s.cuitOrg.includes(busqueda)
    );
  }, [solicitudes, busquedaSolicitudes]);

  const filteredUsuarios = useMemo(() => {
    const busqueda = busquedaUsuarios.toLowerCase();
    if (!busqueda) return usuarios;
    return usuarios.filter(u =>
      u.id.toLowerCase().includes(busqueda) ||
      u.nombre.toLowerCase().includes(busqueda) ||
      u.email.toLowerCase().includes(busqueda) ||
      u.rol.toLowerCase().includes(busqueda)
    );
  }, [usuarios, busquedaUsuarios]);

  const filteredLugares = useMemo(() => {
    const busqueda = busquedaLugares.toLowerCase();
    if (!busqueda) return lugares;
    return lugares.filter(l =>
      l.nombreOrg.toLowerCase().includes(busqueda) || // Modificado para buscar por nombre de Org
      l.direccionLugar.toLowerCase().includes(busqueda)
    );
  }, [lugares, busquedaLugares]);
  // --- FIN LÓGICA DE FILTRADO ---


  // --- FUNCIONES DE ACCIÓN (Solicitudes) ---
  const handleAprobar = (lugarId) => {
    showModal('Confirmar Aprobación', `¿Deseas aprobar esta solicitud?`, 'confirm', () => {
        const solicitudAprobada = solicitudes.find(s => s.id === lugarId);
        if (!solicitudAprobada) return;

        // Añadir a lugares aprobados
        setLugares(prev => [...prev, {
            ...solicitudAprobada, // Copia toda la info
            estado: 'Verificado',
            isPrincipal: false // Asumimos que no es principal al aprobar
        }]);
        // Quitar de solicitudes pendientes
        setSolicitudes(prev => prev.filter(s => s.id !== lugarId));
        
        console.log("Aprobado:", lugarId);
        showModal('Éxito', `El administrador "${solicitudAprobada.nombreOrg}" ha sido aprobado.`, 'success');
    });
  };

  const handleRechazar = (lugarId, nombreOrg) => {
    showModal('Confirmar Rechazo', `¿Rechazar y eliminar la solicitud de "${nombreOrg}"?`, 'danger', () => {
        setSolicitudes(prev => prev.filter(solicitud => solicitud.id !== lugarId));
        console.log("Rechazado:", lugarId);
        showModal('Solicitud Rechazada', `La solicitud de "${nombreOrg}" ha sido rechazada.`, 'info');
    });
  };
  // --- FIN FUNCIONES DE ACCIÓN (Solicitudes) ---

  // --- FUNCIONES DE ACCIÓN (Usuarios) ---
  // --- handleEditarUsuario ELIMINADO ---

  const handleToggleBloqueo = (userId, nombre, estaBloqueado) => {
      const accion = estaBloqueado ? 'Desbloquear' : 'Bloquear';
      showModal(`Confirmar ${accion}`, `¿Deseas ${accion.toLowerCase()} a "${nombre}"?`, 'danger', () => {
          setUsuarios(prevUsuarios => 
              prevUsuarios.map(u => 
                  u.id === userId ? { ...u, bloqueado: !u.bloqueado } : u
              )
          );
          showModal('Éxito', `El usuario "${nombre}" ha sido ${estaBloqueado ? 'desbloqueado' : 'bloqueado'}.`, 'success');
      });
  };
  
  const handleEliminarUsuario = (userId, nombre) => {
       showModal('Confirmar Eliminación', `¿Eliminar permanentemente a "${nombre}"? Esta acción no se puede deshacer.`, 'danger', () => {
          setUsuarios(prevUsuarios => prevUsuarios.filter(u => u.id !== userId));
          showModal('Usuario Eliminado', `"${nombre}" ha sido eliminado.`, 'info');
      });
  };
  // --- FIN FUNCIONES DE ACCIÓN (Usuarios) ---

  // --- FUNCIONES DE ACCIÓN (Lugares Aprobados) ---
  
  // --- NUEVA FUNCIÓN: Ver Información ---
  const handleVerInfoLugar = (lugar) => {
      // Reutiliza la información completa del objeto 'lugar'
      const infoMessage = `
INFORMACIÓN DEL ADMINISTRADOR:
- Nombre: ${lugar.nombreAdmin}
- DNI: ${lugar.dniAdmin}
- Email: ${lugar.emailAdmin}
- Celular: ${lugar.celularAdmin}

INFORMACIÓN DE LA ORGANIZACIÓN:
- Nombre: ${lugar.nombreOrg}
- CUIT: ${lugar.cuitOrg}
- Rubro: ${lugar.rubroOrg}
- Dirección: ${lugar.direccionLugar}
      `;
      
      // Muestra un modal de tipo 'info' (que solo tiene botón "Entendido")
      showModal(`Información: ${lugar.nombreOrg}`, infoMessage, 'info');
  };
  // --- FIN NUEVA FUNCIÓN ---
  
  const handleEliminarLugar = (lugarId, nombreLugar) => {
       const lugar = lugares.find(l => l.id === lugarId);
       if (lugar && lugar.isPrincipal) { 
           showModal('Acción no permitida', 'No puedes eliminar el lugar principal de una cuenta.', 'error');
           return;
       }
       
       showModal('Confirmar Eliminación', `¿Eliminar el lugar "${nombreLugar}"?`, 'danger', () => {
          setLugares(prevLugares => prevLugares.filter(l => l.id !== lugarId));
          showModal('Lugar Eliminado', `"${nombreLugar}" ha sido eliminado.`, 'info');
      });
  };
  // --- FIN FUNCIONES DE ACCIÓN (Lugares Aprobados) ---


  return (
    <>
      <div className="general-admin">
        <aside className="general-admin__sidebar">
          <div className="general-admin__profile">
            <img src="img/profile.jpeg" alt="Avatar del Admin" />
            <h3>Admin General</h3>
            <p>Control Total del Sitio</p>
          </div>
          <nav className="general-admin__nav">
            <a href="#" className="general-admin__nav-link" data-section="dashboard">
              <i className="fas fa-hourglass-half"></i>
              <span>Solicitudes Pendientes</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="users">
              <i className="fas fa-users-cog"></i>
              <span>Gestionar Usuarios</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="lugares">
              <i className="fas fa-check-circle"></i>
              <span>Lugares Aprobados</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="stats">
              <i className="fas fa-chart-line"></i>
              <span>Estadísticas</span>
            </a>
            <a href="#" className="general-admin__nav-link" data-section="settings">
              <i className="fas fa-sliders-h"></i>
              <span>Configuración</span>
            </a>
          </nav>
          <div className="general-admin__sidebar-footer">
            <Link to="/" className="general-admin__return-link">
              <i className="fas fa-sign-out-alt"></i>
              <span>Volver al Sitio</span>
            </Link>
          </div>
        </aside>

        <main className="general-admin__content">
          
          {/* --- SECCIÓN SOLICITUDES PENDIENTES --- */}
          <section id="section-dashboard" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-hourglass-half"></i> Solicitudes Pendientes de Aprobación</h1>
            </div>

            <div className="general-admin__search-bar">
                <i className="fas fa-search general-admin__search-icon"></i>
                <input 
                    type="text" 
                    placeholder="Buscar por nombre de admin, email, CUIT, organización..." 
                    className="general-admin__search-input"
                    value={busquedaSolicitudes}
                    onChange={(e) => setBusquedaSolicitudes(e.target.value)}
                />
            </div>

            <div className="general-admin__card-grid">
              {filteredSolicitudes.length > 0 ? (
                filteredSolicitudes.map(solicitud => (
                  <article className="general-admin__card" key={solicitud.id}>
                    
                    <div className="card__header">
                      <h3 className="card__title">{solicitud.nombreOrg}</h3>
                      <span className="card__status card__status--pending">{solicitud.rubroOrg}</span>
                    </div>

                    <div className="card__body">
                      <h4 className="card__subtitle">Datos del Administrador</h4>
                      <div className="card__info-item">
                        <i className="fas fa-user"></i>
                        <span>{solicitud.nombreAdmin} (DNI: {solicitud.dniAdmin})</span>
                      </div>
                      <div className="card__info-item">
                        <i className="fas fa-envelope"></i>
                        <a href={`mailto:${solicitud.emailAdmin}`}>{solicitud.emailAdmin}</a>
                      </div>
                      <div className="card__info-item">
                        <i className="fas fa-phone"></i>
                        <a href={`tel:${solicitud.celularAdmin}`}>{solicitud.celularAdmin}</a>
                      </div>

                      <h4 className="card__subtitle">Datos del Establecimiento</h4>
                      <div className="card__info-item">
                        <i className="fas fa-id-card"></i>
                        <span>CUIT: {solicitud.cuitOrg}</span>
                      </div>
                      <div className="card__info-item">
                        <i className="fas fa-map-marker-alt"></i>
                        <span>{solicitud.direccionLugar}</span>
                      </div>
                      
                      <h4 className="card__subtitle">Documentación</h4>
                      <div className="card__doc-links">
                        <a href={solicitud.linkConstanciaAfip} target="_blank" rel="noopener noreferrer" className="general-admin__btn general-admin__btn--secondary">
                           <i className="fas fa-file-image"></i> Ver Constancia AFIP
                        </a>
                        <a href={solicitud.linkComprobanteLugar} target="_blank" rel="noopener noreferrer" className="general-admin__btn general-admin__btn--secondary">
                           <i className="fas fa-file-pdf"></i> Ver Comprobante Lugar
                        </a>
                      </div>
                    </div>

                    <div className="card__actions">
                      <button 
                        className="general-admin__btn general-admin__btn--approve" 
                        title="Aprobar"
                        onClick={() => handleAprobar(solicitud.id, solicitud.nombreOrg)}
                      >
                        <i className="fas fa-check"></i> Aprobar
                      </button>
                      <button 
                        className="general-admin__btn general-admin__btn--delete" 
                        title="Rechazar"
                        onClick={() => handleRechazar(solicitud.id, solicitud.nombreOrg)}
                      >
                        <i className="fas fa-trash-alt"></i> Rechazar
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="admin-panel__empty-message" style={{gridColumn: '1 / -1'}}>
                  <p>{busquedaSolicitudes ? 'No se encontraron solicitudes que coincidan.' : 'No hay solicitudes pendientes.'}</p>
                </div>
              )}
            </div>
          </section>

          {/* --- SECCIÓN GESTIONAR USUARIOS (MODIFICADA) --- */}
          <section id="section-users" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-users-cog"></i> Gestión de Usuarios</h1>
            </div>

            <div className="general-admin__search-bar">
                <i className="fas fa-search general-admin__search-icon"></i>
                <input 
                    type="text" 
                    placeholder="Buscar por ID, nombre, email o rol..." 
                    className="general-admin__search-input"
                    value={busquedaUsuarios}
                    onChange={(e) => setBusquedaUsuarios(e.target.value)}
                />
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
                  {filteredUsuarios.map(user => (
                    <tr key={user.id} className={user.bloqueado ? 'general-admin__table-row--blocked' : ''}>
                      <td>{user.id}</td>
                      <td>{user.nombre}</td>
                      <td>{user.email}</td>
                      <td>{user.rol}</td>
                      <td className="general-admin__table-actions">
                        {/* --- BOTÓN EDITAR ELIMINADO --- */}
                        <button 
                          className={`general-admin__btn general-admin__btn--icon ${user.bloqueado ? 'general-admin__btn--approve' : 'general-admin__btn--delete'}`} 
                          title={user.bloqueado ? 'Desbloquear' : 'Bloquear'}
                          onClick={() => handleToggleBloqueo(user.id, user.nombre, user.bloqueado)}
                        >
                          <i className={`fas ${user.bloqueado ? 'fa-unlock' : 'fa-user-lock'}`}></i>
                        </button>
                         <button 
                            className="general-admin__btn general-admin__btn--icon general-admin__btn--delete" 
                            title="Eliminar Usuario"
                            onClick={() => handleEliminarUsuario(user.id, user.nombre)}
                          >
                            <i className="fas fa-user-slash"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsuarios.length === 0 && (
                      <tr>
                          <td colSpan="5" className="admin-panel__empty-message">
                            {busquedaUsuarios ? 'No se encontraron usuarios.' : 'No hay usuarios para mostrar.'}
                          </td>
                      </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          
          {/* --- NUEVA SECCIÓN: LUGARES APROBADOS --- */}
          <section id="section-lugares" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-check-circle"></i> Lugares Aprobados</h1>
            </div>

            <div className="general-admin__search-bar">
                <i className="fas fa-search general-admin__search-icon"></i>
                <input 
                    type="text" 
                    placeholder="Buscar por nombre o dirección..." 
                    className="general-admin__search-input"
                    value={busquedaLugares}
                    onChange={(e) => setBusquedaLugares(e.target.value)}
                />
            </div>

            <div className="general-admin__card-grid">
              {filteredLugares.length > 0 ? (
                filteredLugares.map(lugar => (
                  <article className="general-admin__card" key={lugar.id}>
                    <div className="card__header">
                      <h3 className="card__title">{lugar.nombreOrg} {lugar.isPrincipal ? '(Principal)' : ''}</h3>
                      <span className="card__status card__status--active">{lugar.estado}</span>
                    </div>
                    <div className="card__body">
                       {/* Mostramos la misma info que en solicitudes pendientes */}
                       <h4 className="card__subtitle">Datos del Administrador</h4>
                        <div className="card__info-item">
                            <i className="fas fa-user"></i>
                            <span>{lugar.nombreAdmin}</span>
                        </div>
                        <div className="card__info-item">
                            <i className="fas fa-envelope"></i>
                            <a href={`mailto:${lugar.emailAdmin}`}>{lugar.emailAdmin}</a>
                        </div>
                        <h4 className="card__subtitle">Datos del Establecimiento</h4>
                        <div className="card__info-item">
                            <i className="fas fa-id-card"></i>
                            <span>CUIT: {lugar.cuitOrg}</span>
                        </div>
                        <div className="card__info-item">
                            <i className="fas fa-map-marker-alt"></i>
                            <span>{lugar.direccionLugar}</span>
                        </div>
                    </div>
                    <div className="card__actions">
                      {/* --- BOTÓN EDITAR CAMBIADO A "VER INFO" --- */}
                      <button 
                        className="general-admin__btn general-admin__btn--icon general-admin__btn--info" 
                        title="Ver Información" 
                        onClick={() => handleVerInfoLugar(lugar)}>
                        <i className="fas fa-info-circle"></i>
                      </button>
                      <button 
                        className="general-admin__btn general-admin__btn--icon general-admin__btn--delete" 
                        title="Eliminar"
                        onClick={() => handleEliminarLugar(lugar.id, lugar.nombreOrg)}>
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="admin-panel__empty-message" style={{gridColumn: '1 / -1'}}>
                  <p>{busquedaLugares ? 'No se encontraron lugares.' : 'No hay lugares aprobados.'}</p>
                </div>
              )}
            </div>
          </section>
          {/* --- FIN NUEVA SECCIÓN --- */}


          {/* --- SECCIÓN ESTADÍSTICAS (SIN CAMBIOS) --- */}
          <section id="section-stats" className="general-admin__section">
            <div className="general-admin__header">
              <h1><i className="fas fa-chart-line"></i> Estadísticas Generales</h1>
            </div>
            <div className="general-admin__stats-grid">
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

          {/* --- SECCIÓN CONFIGURACIÓN (SIN CAMBIOS) --- */}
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