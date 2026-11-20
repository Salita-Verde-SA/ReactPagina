import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';

import '../css/AdminDeveloper/VistaAdmBoli.css';
import { apiFetch } from '../services/api';

function VistaAdminBoliche() {
  const { showModal } = useContext(ModalContext);
  const [seccionActiva, setSeccionActiva] = useState('estadisticas');
  
  const [estadisticaVisible, setEstadisticaVisible] = useState('general');

  // Estados para Configuración
  const [nombreBoliche, setNombreBoliche] = useState('Nikki Club');
  const [descripcionBoliche, setDescripcionBoliche] = useState('El mejor boliche de Mendoza.');
  const [direccionBoliche, setDireccionBoliche] = useState('Av. San Martín 1234, Mendoza');
  const [emailContacto, setEmailContacto] = useState('contacto@nikkiclub.com');
  const [telefonoContacto, setTelefonoContacto] = useState('+54 261 456-7890');
  const [emailAdmin, setEmailAdmin] = useState('admin@nikkiclub.com');
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');

  // --- MODIFICADO: Estados para Gestionar Lugares ---
  const [nuevoNombreLugar, setNuevoNombreLugar] = useState(''); // <-- NUEVO
  const [nuevaDireccionLugar, setNuevaDireccionLugar] = useState('');
  const [nuevoComprobanteLugar, setNuevoComprobanteLugar] = useState(null);
  const [nuevoComprobanteLugarNombre, setNuevoComprobanteLugarNombre] = useState(null);
  // --- FIN MODIFICADO ---

  // --- NUEVO: tipo de lugar en el alta ---
  const [nuevoTipoLugar, setNuevoTipoLugar] = useState('Boliche');

  // Estados dinámicos para eventos y lugares
  const [eventos, setEventos] = useState([
    { id: 'evt-1', nombre: 'Fiesta Electrónica', lugar: 'Nikki Club', fecha: '18 Oct', vendidos: '350 / 400', ingresos: '$ 1,75M', estado: 'Activo' },
    { id: 'evt-2', nombre: 'Noche Reggaetón', lugar: 'Estadio Geba', fecha: '25 Oct', vendidos: '280 / 350', ingresos: '$ 1,12M', estado: 'Desactivado' }
  ]);

  // MODIFICADO: agregar "tipo" a cada lugar
  const [lugares, setLugares] = useState([
    { id: 'lugar-1', nombre: nombreBoliche, direccion: direccionBoliche, estado: 'Verificado', isPrincipal: true, tipo: 'Boliche' },
    { id: 'lugar-2', nombre: 'Estadio Geba', direccion: 'Av. Corrientes 1234, CABA', estado: 'Verificado', isPrincipal: false, tipo: 'Estadio' },
    { id: 'lugar-3', nombre: 'Salón XYZ', direccion: 'Calle Falsa 123, Avellaneda', estado: 'Pendiente', isPrincipal: false, tipo: 'Otro' }
  ]);

  // Arrays derivados (se actualizan solos cuando 'lugares' cambia)
  const lugaresAprobados = lugares.filter(l => l.estado === 'Verificado');
  const lugaresPendientes = lugares.filter(l => l.estado === 'Pendiente');


  // Manejador de navegación
  const handleNavClick = (seccion) => setSeccionActiva(seccion);

  // Submit Configuración (sin cambios)
  const handleConfigSubmit = (e) => {
    e.preventDefault();
    if (passwordActual && !passwordNueva) { showModal('Contraseña Nueva Requerida', 'Ingresa la nueva contraseña.', 'warning'); return; }
    if (!passwordActual && passwordNueva) { showModal('Contraseña Actual Requerida', 'Ingresa tu contraseña actual.', 'warning'); return; }
    if (passwordActual && passwordNueva && passwordNueva.length < 8) { showModal('Contraseña Débil', 'La nueva contraseña debe tener al menos 8 caracteres.', 'warning'); return; }
    
    showModal('Configuración Guardada', 'Los cambios han sido guardados.', 'success');
  };

  // Funcionalidad Eliminar Evento
  const handleEliminarEvento = (eventoId, nombreEvento) => {
      showModal('Confirmar Eliminación', `¿Eliminar "${nombreEvento}"?`, 'danger', () => { 
          setEventos(prevEventos => prevEventos.filter(evento => evento.id !== eventoId));
          console.log(`Eliminando evento: ${eventoId}`);
          showModal('Evento Eliminado', `"${nombreEvento}" ha sido eliminado.`, 'info');
      });
  };

  // Manejador para escanear QR
  const handleEscanearQR = async () => {
      let qrDataObtenida = null;
      const isMobile = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
      if (isMobile) {
          qrDataObtenida = prompt("Simulación Cámara Móvil:\n(En una app real se usaría la cámara)\nIngresa los datos del QR:");
      } else {
          qrDataObtenida = prompt("Escaner QR Escritorio:\nIngresa el código QR manualmente:");
      }
      if (!qrDataObtenida) {
          showModal('Escaneo Cancelado', 'No se obtuvieron datos del QR.', 'info');
          return;
      }
      console.log(`Validando QR: ${qrDataObtenida}`);
      const esValido = Math.random() > 0.3;
      const mensaje = esValido ? `Entrada válida. ¡Acceso permitido!` : `Entrada inválida o ya utilizada.`;
      const tipoModal = esValido ? 'success' : 'error';
      showModal(esValido ? 'Acceso Permitido' : 'Acceso Denegado', mensaje, tipoModal);
  };

  // --- MODIFICADO: Manejadores para el formulario de Lugar ---
  const handleLugarFormChange = (e) => {
      const { name, value } = e.target;
      if (name === 'nombreLugar') {
          setNuevoNombreLugar(value);
      } else if (name === 'direccionLugar') {
          setNuevaDireccionLugar(value);
      } else if (name === 'tipoLugar') {
          setNuevoTipoLugar(value);
      }
  };

  const handleLugarFileChange = (e) => {
      const file = e.target.files[0];
      if (!file) { return; }
      if (!file.type.startsWith("image/") && file.type !== 'application/pdf') {
          showModal("Archivo Inválido", "Sube una imagen (JPG, PNG) o un PDF.", "error");
          e.target.value = null; return;
      }
      setNuevoComprobanteLugar(file);
      setNuevoComprobanteLugarNombre(file.name);
  };

  const handleLugarFormSubmit = async (e) => {
      e.preventDefault();
      
      if (!nuevoNombreLugar || !nuevaDireccionLugar || !nuevoComprobanteLugar || !nuevoTipoLugar) {
          showModal("Campos Incompletos", "Debes completar nombre, dirección, tipo y comprobante.", "warning");
          return;
      }
      
      try {
          const response = await apiFetch('/lugares', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                  administradorId: 'ID_DEL_ADMIN', // reemplazar por auth real
                  nombre: nuevoNombreLugar,
                  direccion: nuevaDireccionLugar,
                  localidad: 'CAPITAL',
                  esPrincipal: false,
                  tipo: nuevoTipoLugar // --- NUEVO: tipo de lugar ---
              })
          });

          if (!response.ok) throw new Error('Error al crear lugar');
          const lugarCreado = await response.json();
          console.log('Lugar creado con ID:', lugarCreado.id);

          // Subir comprobante de domicilio
          const formDataComprobante = new FormData();
          formDataComprobante.append('archivo', nuevoComprobanteLugar);
          
          const uploadResponse = await apiFetch(
              `/lugares/${lugarCreado.id}/comprobante-domicilio`,
              {
                  method: 'POST',
                  body: formDataComprobante,
                  credentials: 'include'
              }
          );

          if (!uploadResponse.ok) {
              console.error('Error al subir comprobante');
          }

          // Añadir al estado local con el tipo
          setLugares(prevLugares => [...prevLugares, {
              id: lugarCreado.id,
              nombre: nuevoNombreLugar,
              direccion: nuevaDireccionLugar,
              estado: 'Pendiente',
              isPrincipal: false,
              tipo: nuevoTipoLugar
          }]);

          showModal("Solicitud Enviada", "El nuevo lugar ha sido enviado a verificación.", "success");
          
          // Limpiar formulario
          setNuevoNombreLugar('');
          setNuevaDireccionLugar('');
          setNuevoComprobanteLugar(null);
          setNuevoComprobanteLugarNombre(null);
          document.getElementById('lugar-comprobante-input').value = null;

      } catch (error) {
          console.error('Error:', error);
          showModal("Error", "No se pudo crear el lugar.", "error");
      }
  };
  // --- FIN MODIFICADO ---
  
  // Manejador para click en tabla de lugares
  const handleLugarClick = (lugarId) => {
      const lugar = lugaresAprobados.find(l => l.id === lugarId); 
      if (lugar) {
          setEstadisticaVisible(lugar.id); 
          setSeccionActiva('estadisticas');
      }
  };

  // Manejadores de acciones para Lugares
  const handleEditarLugar = (lugar) => {
      showModal('Editar Lugar', `Simulando edición para "${lugar.nombre}".`, 'info');
      console.log("Editando lugar:", lugar.id);
  };

  const handleEliminarLugar = (lugarId, nombreLugar) => {
      const lugar = lugares.find(l => l.id === lugarId);
      if (lugar && lugar.isPrincipal) { 
          showModal('Acción no permitida', 'No puedes eliminar el lugar principal de tu cuenta.', 'error');
          return;
      }
      
      showModal('Confirmar Eliminación', `¿Eliminar/Rechazar el lugar "${nombreLugar}"?`, 'danger', () => {
          setLugares(prevLugares => prevLugares.filter(l => l.id !== lugarId));
          console.log(`Eliminando lugar: ${lugarId}`);
          showModal('Lugar Eliminado', `"${nombreLugar}" ha sido eliminado.`, 'info');
      });
  };

  // Componente interno para mostrar estadísticas
  const EstadisticaContenido = ({ tipo }) => {
      let statsData = { tickets: '0', ingresos: '$ 0', ocupacion: '0%' };
      let nombreLugar = "General";

      if (tipo === 'general') {
          statsData = { tickets: '1,250', ingresos: '$ 5,8M', ocupacion: '85%' };
          nombreLugar = "General";
      } else {
          const lugar = lugaresAprobados.find(l => l.id === tipo);
          nombreLugar = lugar ? lugar.nombre : 'Desconocido';
          if (tipo === 'lugar-1') { 
              statsData = { tickets: '800', ingresos: '$ 3,2M', ocupacion: '90%' };
          } else if (tipo === 'lugar-2') {
              statsData = { tickets: '450', ingresos: '$ 2,6M', ocupacion: '80%' };
          }
      }

      return (
          <div className="admin-panel__stats-content-wrapper">
              <div className="admin-panel__stats-grid">
                 <div className="admin-panel__stat-card"> 
                    <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#2a9d8f' }}> <i className="fas fa-ticket-alt"></i> </div> 
                    <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{statsData.tickets}</span> <span className="admin-panel__stat-card-label">Tickets Vendidos</span> </div> 
                 </div>
                 <div className="admin-panel__stat-card"> 
                    <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#e76f51' }}> <i className="fas fa-dollar-sign"></i> </div> 
                    <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{statsData.ingresos}</span> <span className="admin-panel__stat-card-label">Ingresos</span> </div> 
                 </div>
                 <div className="admin-panel__stat-card"> 
                    <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#f4a261' }}> <i className="fas fa-users"></i> </div> 
                    <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{statsData.ocupacion}</span> <span className="admin-panel__stat-card-label">Ocupación Prom.</span> </div> 
                 </div>
              </div>
              <div className="admin-panel__chart-container">
                <h2><i className="fas fa-chart-bar"></i> Rendimiento de Ventas ({nombreLugar})</h2>
                <img src="https://placehold.co/600x300/333333/ffffff?text=Gráfico+de+Ventas" alt="Gráfico" style={{ width: '100%', maxWidth: '600px', marginTop: '15px', borderRadius: '8px' }} />
              </div>
          </div>
      );
  };


  return (
    <div className="admin-panel">
      {/* Sidebar (sin cambios) */}
      <div className="admin-panel__sidebar">
        <div className="admin-panel__profile">
             <img src="https://placehold.co/100x100/2a2a2a/ffffff?text=Logo" alt="Logo" style={{ borderRadius: '50%', width: '80px', height: '80px' }} />
             <h3>{nombreBoliche}</h3>
             <p>{direccionBoliche}</p>
        </div>
        <nav className="admin-panel__nav">
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'estadisticas' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('estadisticas'); }}> <i className="fas fa-chart-line"></i> <span>Estadísticas</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'eventos' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('eventos'); }}> <i className="fas fa-calendar-alt"></i> <span>Gestionar Eventos</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'escanear' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('escanear'); }}> <i className="fas fa-qrcode"></i> <span>Escanear Entradas</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'lugares' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('lugares'); }}> <i className="fas fa-map-marker-alt"></i> <span>Gestionar Lugares</span> </a>
          <a href="#" className={`admin-panel__nav-link ${seccionActiva === 'configuracion' ? 'admin-panel__nav-link--active' : ''}`} onClick={(e) => { e.preventDefault(); handleNavClick('configuracion'); }}> <i className="fas fa-cog"></i> <span>Configuración</span> </a>
        </nav>
        <div className="admin-panel__sidebar-footer">
           <Link to="/" className="admin-panel__return-link"> <i className="fas fa-sign-out-alt"></i> <span>Volver al Sitio</span> </Link>
        </div>
      </div>

      {/* Content */}
      <div className="admin-panel__content">
        
        {/* Sección Estadísticas (sin cambios) */}
        <section id="section-stats" className={`admin-panel__section ${seccionActiva === 'estadisticas' ? 'admin-panel__section--active' : ''}`}>
           <div className="admin-panel__header">
              <h1><i className="fas fa-chart-line"></i> Resumen de Estadísticas</h1>
            </div>
            <div className="admin-panel__tabs">
                <button 
                    className={`admin-panel__tab-button ${estadisticaVisible === 'general' ? 'admin-panel__tab-button--active' : ''}`}
                    onClick={() => setEstadisticaVisible('general')}
                >
                    <i className="fas fa-globe-americas"></i> General
                </button>
                {lugaresAprobados.map(lugar => (
                    <button
                        key={lugar.id}
                        className={`admin-panel__tab-button ${estadisticaVisible === lugar.id ? 'admin-panel__tab-button--active' : ''}`}
                        onClick={() => setEstadisticaVisible(lugar.id)}
                    >
                        <i className="fas fa-map-marker-alt"></i> {lugar.nombre}
                    </button>
                ))}
            </div>
            <EstadisticaContenido tipo={estadisticaVisible} />
        </section>


        {/* Sección Eventos (sin cambios) */}
        <section id="section-events" className={`admin-panel__section ${seccionActiva === 'eventos' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header">
              <h1> <i className="fas fa-calendar-alt"></i> Tus Eventos </h1>
              <Link to="/crear-evento-boliche" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-plus"></i> Crear Nuevo Evento </Link>
            </div>
            
            <div className="admin-panel__card-grid">
              {eventos.map(evento => (
                <article className="admin-panel__card" key={evento.id}>
                    <div className="card__header">
                        <h3 className="card__title">{evento.nombre}</h3>
                        <span className={`card__status ${evento.estado === 'Activo' ? 'card__status--active' : 'card__status--inactive'}`}>
                            {evento.estado}
                        </span>
                    </div>
                    <div className="card__body">
                        <div className="card__info-item">
                            <i className="fas fa-map-marker-alt"></i>
                            <span>{evento.lugar}</span>
                        </div>
                        <div className="card__info-item">
                            <i className="fas fa-calendar"></i>
                            <span>{evento.fecha}</span>
                        </div>
                        <div className="card__info-item">
                            <i className="fas fa-ticket-alt"></i>
                            <span>{evento.vendidos}</span>
                        </div>
                        <div className="card__info-item">
                            <i className="fas fa-dollar-sign"></i>
                            <span>{evento.ingresos}</span>
                        </div>
                    </div>
                    <div className="card__actions">
                        <Link to={`/editar-evento/${evento.id}`} className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit" title="Editar">
                          <i className="fas fa-pencil-alt"></i>
                        </Link> 
                        <button 
                          className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete" 
                          title="Eliminar" 
                          onClick={() => handleEliminarEvento(evento.id, evento.nombre)}
                        >
                          <i className="fas fa-trash-alt"></i>
                        </button> 
                    </div>
                </article>
              ))}
              {eventos.length === 0 && (
                  <p className="admin-panel__empty-message">No tienes eventos activos.</p>
              )}
            </div>
        </section>

        {/* Sección Escanear Entradas (sin cambios) */}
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

        {/* --- SECCIÓN GESTIONAR LUGARES (MODIFICADA) --- */}
        <section id="section-places" className={`admin-panel__section ${seccionActiva === 'lugares' ? 'admin-panel__section--active' : ''}`}>
            <div className="admin-panel__header">
              <h1> <i className="fas fa-map-marker-alt"></i> Gestionar Lugares </h1>
            </div>

            {/* Formulario para agregar nuevo lugar (MODIFICADO) */}
            <form className="admin-panel__form" onSubmit={handleLugarFormSubmit}>
              <div className="admin-panel__form-section">
                <h2> <i className="fas fa-plus-circle"></i> Agregar Nuevo Lugar a Verificar </h2>
                <p className="form-hint" style={{margin: '-20px 0 20px 0', fontSize: '0.9rem', color: 'var(--texto-secundario)'}}>
                    Agrega un nuevo establecimiento. Será verificado antes de poder crear eventos en él.
                </p>

                {/* --- CAMPO NOMBRE AÑADIDO --- */}
                <div className="admin-panel__form-group">
                  <label htmlFor="lugar-nombre">Nombre del Lugar *</label>
                  <input
                    type="text"
                    id="lugar-nombre"
                    name="nombreLugar" 
                    placeholder="Ej: Salón El Sol"
                    value={nuevoNombreLugar}
                    onChange={handleLugarFormChange}
                    required
                  />
                </div>
                {/* --- FIN CAMPO NOMBRE --- */}

                <div className="admin-panel__form-group">
                  <label htmlFor="lugar-direccion">Dirección Completa del Lugar *</label>
                  <input
                    type="text"
                    id="lugar-direccion"
                    name="direccionLugar"
                    placeholder="Ej: Av. Siempreviva 742, Springfield"
                    value={nuevaDireccionLugar}
                    onChange={handleLugarFormChange}
                    required
                  />
                </div>

                {/* --- NUEVO: Tipo de lugar --- */}
                <div className="admin-panel__form-group">
                  <label htmlFor="lugar-tipo">Tipo de Lugar *</label>
                  <select
                    id="lugar-tipo"
                    name="tipoLugar"
                    value={nuevoTipoLugar}
                    onChange={handleLugarFormChange}
                    required
                  >
                    <option value="Boliche">Boliche</option>
                    <option value="Bar">Bar</option>
                    <option value="Centro Cultural">Centro Cultural</option>
                    <option value="Estadio">Estadio</option>
                    <option value="Teatro">Teatro</option>
                    <option value="Restaurante">Restaurante</option>
                    <option value="Feria">Feria</option>
                    <option value="Museo">Museo</option>
                    <option value="Bodega">Bodega</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>

                <div className="admin-panel__form-group">
                    <label htmlFor="lugar-comprobante-input" className="file-upload-button">
                        <i className="fas fa-file-upload"></i> 
                        {nuevoComprobanteLugarNombre ? 'Comprobante Cargado' : 'Subir Comprobante de Domicilio *'}
                    </label>
                    <input 
                      type="file" 
                      id="lugar-comprobante-input" 
                      name="comprobanteLugar" 
                      accept=".pdf,.jpg,.jpeg,.png" 
                      onChange={handleLugarFileChange} 
                      required 
                      style={{ display: 'none' }}
                    />
                    {nuevoComprobanteLugarNombre && (
                      <div className="file-name-preview">
                        <i className="fas fa-file-alt"></i> {nuevoComprobanteLugarNombre}
                      </div>
                    )}
                     <p className="form-hint">
                        Boleta de servicio (luz, agua) o habilitación (PDF, JPG, PNG).
                    </p>
                </div>
                <div className="admin-panel__form-actions" style={{borderTop: 'none', paddingTop: '10px'}}>
                   <button type="submit" className="admin-panel__btn admin-panel__btn--primary">
                      <i className="fas fa-paper-plane"></i> Enviar a Verificación
                   </button>
                </div>
              </div>
            </form>
            
            {/* Listado de Lugares (Leído desde 'lugares') */}
            <div className="admin-panel__form-section" style={{marginTop: '2rem'}}>
                 <h2> <i className="fas fa-check-circle"></i> Lugares </h2>
                 <div className="admin-panel__card-grid">
                    {lugares.map(lugar => (
                        <article 
                            key={lugar.id} 
                            className={`admin-panel__card ${lugar.estado === 'Verificado' ? 'admin-panel__card--clickable' : ''}`}
                            onClick={() => lugar.estado === 'Verificado' && handleLugarClick(lugar.id)}
                            title={lugar.estado === 'Verificado' ? 'Ver estadísticas de este lugar' : 'Este lugar está pendiente de aprobación'}
                        >
                            <div className="card__header">
                                <h3 className="card__title">{lugar.nombre} {lugar.isPrincipal ? '(Principal)' : ''}</h3>
                                <span className={`card__status ${lugar.estado === 'Verificado' ? 'card__status--active' : 'card__status--pending'}`}>
                                    {lugar.estado}
                                </span>
                            </div>
                             <div className="card__body">
                                <div className="card__info-item">
                                    <i className="fas fa-map-marker-alt"></i>
                                    <span>{lugar.direccion}</span>
                                </div>
                            </div>
                            <div className="card__actions">
                                {lugar.estado === 'Verificado' ? (
                                    <>
                                        <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit" title="Editar" onClick={(e) => { e.stopPropagation(); handleEditarLugar(lugar); }}>
                                            <i className="fas fa-pencil-alt"></i>
                                        </button>
                                        <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete" title="Eliminar" onClick={(e) => { e.stopPropagation(); handleEliminarLugar(lugar.id, lugar.nombre); }}>
                                            <i className="fas fa-trash-alt"></i>
                                        </button>
                                    </>
                                ) : (
                                    <button className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete" title="Rechazar/Eliminar" onClick={(e) => { e.stopPropagation(); handleEliminarLugar(lugar.id, lugar.nombre); }}>
                                        <i className="fas fa-trash-alt"></i>
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                    {lugares.length === 0 && (
                        <p className="admin-panel__empty-message">No tienes lugares registrados.</p>
                    )}
                 </div>
            </div>
        </section>

        {/* Sección Configuración (sin cambios) */}
        <section id="section-config" className={`admin-panel__section ${seccionActiva === 'configuracion' ? 'admin-panel__section--active' : ''}`}>
            <div className="admin-panel__header"> <h1><i className="fas fa-cog"></i> Configuración</h1> </div>
            <form className="admin-panel__form" onSubmit={handleConfigSubmit}>
              <div className="admin-panel__form-section"> <h2>Perfil del Boliche</h2>
                <div className="admin-panel__form-group"> 
                  <label htmlFor="config-club-name">Nombre</label> 
                  <input type="text" id="config-club-name" value={nombreBoliche} disabled /> 
                </div>
                <div className="admin-panel__form-group"> 
                  <label htmlFor="config-club-description">Descripción</label> 
                  <textarea id="config-club-description" value={descripcionBoliche} onChange={(e) => setDescripcionBoliche(e.target.value)} rows="3"></textarea> 
                </div>
                <div className="admin-panel__form-group"> 
                  <label htmlFor="config-club-address">Dirección</label> 
                  <input type="text" id="config-club-address" value={direccionBoliche} disabled /> 
                </div>
                <div className="admin-panel__form-group"> 
                  <label htmlFor="config-club-logo">Logo</label> 
                  <input type="file" id="config-club-logo" accept="image/*" /> 
                </div>
              </div>
              <div className="admin-panel__form-section"> <h2>Contacto</h2>
                 <div className="admin-panel__form-group"> <label htmlFor="config-contact-email">Email Público</label> <input type="email" id="config-contact-email" value={emailContacto} onChange={(e) => setEmailContacto(e.target.value)} /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-contact-phone">Teléfono</label> <input type="tel" id="config-contact-phone" value={telefonoContacto} onChange={(e) => setTelefonoContacto(e.target.value)} /> </div>
              </div>
              <div className="admin-panel__form-section"> <h2>Seguridad</h2>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-email">Email Admin</label> <input type="email" id="config-admin-email" value={emailAdmin} onChange={(e) => setEmailAdmin(e.target.value)} /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-pass-current">Contraseña Actual</label> <input type="password" id="config-admin-pass-current" value={passwordActual} onChange={(e) => setPasswordActual(e.target.value)} placeholder="Dejar en blanco para no cambiar" /> </div>
                 <div className="admin-panel__form-group"> <label htmlFor="config-admin-pass-new">Nueva Contraseña</label> <input type="password" id="config-admin-pass-new" value={passwordNueva} onChange={(e) => setPasswordNueva(e.target.value)} placeholder="Mínimo 8 caracteres" /> </div>
              </div>
              <div className="admin-panel__form-actions"> <button type="submit" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-save"></i> Guardar Cambios </button> </div>
            </form>
        </section>
      </div> {/* Fin Content */}
    </div> // Fin Admin Panel
  );
}

export default VistaAdminBoliche;