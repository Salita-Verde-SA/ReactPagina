import React, { useState, useContext, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { LOCALIDADES } from '../context/LocalidadContext';
import EstadoConsulta from '../components/EstadoConsulta';
import { misEventos, eliminarEvento } from '../services/eventosService';
import { misLugares, crearLugar, subirComprobanteLugar } from '../services/lugaresService';
import { lugaresData, TIPOS_LUGAR } from '../utils/catalogos';
import { formatearFechaEvento } from '../utils/imagenes';

import '../css/AdminDeveloper/VistaAdmBoli.css';

const TAMANIO_PAGINA_EVENTOS = 50;

const etiquetaTipo = (tipo) => lugaresData.find((l) => l.tipoLugar === tipo)?.alt || tipo;

function VistaAdminBoliche() {
  const { showModal } = useContext(ModalContext);
  const { usuario } = useAuth();
  const [seccionActiva, setSeccionActiva] = useState('estadisticas');
  const [estadisticaVisible, setEstadisticaVisible] = useState('general');

  // Lugares del gerente (GET /lugares/mios)
  const [lugares, setLugares] = useState([]);
  const [cargandoLugares, setCargandoLugares] = useState(true);
  const [errorLugares, setErrorLugares] = useState(null);

  // Eventos del gerente (GET /publicaciones/mias, paginado)
  const [eventos, setEventos] = useState([]);
  const [paginaEventos, setPaginaEventos] = useState(0);
  const [totalPaginasEventos, setTotalPaginasEventos] = useState(0);
  const [cargandoEventos, setCargandoEventos] = useState(true);
  const [errorEventos, setErrorEventos] = useState(null);

  // Alta de lugar
  const [nuevoNombreLugar, setNuevoNombreLugar] = useState('');
  const [nuevaDireccionLugar, setNuevaDireccionLugar] = useState('');
  const [nuevoTipoLugar, setNuevoTipoLugar] = useState(TIPOS_LUGAR[1]);
  const [nuevaLocalidadLugar, setNuevaLocalidadLugar] = useState(
    () => (LOCALIDADES.some((l) => l.id === usuario?.localidad) ? usuario.localidad : LOCALIDADES[0].id)
  );
  const [nuevoComprobanteLugar, setNuevoComprobanteLugar] = useState(null);
  const [enviandoLugar, setEnviandoLugar] = useState(false);

  const cargarLugares = useCallback(() => {
    setCargandoLugares(true);
    setErrorLugares(null);
    return misLugares()
      .then((datos) => setLugares(Array.isArray(datos) ? datos : []))
      .catch((error) => setErrorLugares(error.message || 'No se pudieron cargar tus lugares.'))
      .finally(() => setCargandoLugares(false));
  }, []);

  const cargarEventos = useCallback((pagina = 0) => {
    setCargandoEventos(true);
    setErrorEventos(null);
    return misEventos({ page: pagina, size: TAMANIO_PAGINA_EVENTOS, incluirPasados: true })
      .then((datos) => {
        const items = datos?.contenido || [];
        setEventos((previos) => (pagina === 0 ? items : [...previos, ...items]));
        setPaginaEventos(datos?.pagina ?? pagina);
        setTotalPaginasEventos(datos?.totalPaginas ?? 0);
      })
      .catch((error) => setErrorEventos(error.message || 'No se pudieron cargar tus eventos.'))
      .finally(() => setCargandoEventos(false));
  }, []);

  useEffect(() => {
    cargarLugares();
    cargarEventos(0);
  }, [cargarLugares, cargarEventos]);

  const lugaresAprobados = lugares.filter((l) => l.verificado);
  const lugarPrincipal = lugaresAprobados[0] || lugares[0] || null;

  const handleNavClick = (seccion) => setSeccionActiva(seccion);

  const handleEliminarEvento = (evento) => {
    showModal('Confirmar eliminación', `¿Eliminar "${evento.titulo}"?`, 'danger', async () => {
      try {
        await eliminarEvento(evento.id);
        setEventos((previos) => previos.filter((e) => e.id !== evento.id));
        showModal('Evento eliminado', `"${evento.titulo}" ha sido eliminado.`, 'info');
      } catch (error) {
        showModal('Error', error.message || 'No se pudo eliminar el evento.', 'error');
      }
    });
  };

  const handleLugarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) { return; }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      showModal('Archivo Inválido', 'Sube una imagen (JPG, PNG) o un PDF.', 'error');
      e.target.value = null;
      return;
    }
    setNuevoComprobanteLugar(file);
  };

  const handleLugarFormSubmit = async (e) => {
    e.preventDefault();
    if (enviandoLugar) return;

    if (!nuevoNombreLugar.trim() || !nuevaDireccionLugar.trim() || !nuevoComprobanteLugar) {
      showModal('Campos Incompletos', 'Debes completar nombre, dirección, tipo, localidad y comprobante.', 'warning');
      return;
    }

    setEnviandoLugar(true);
    try {
      const lugarCreado = await crearLugar({
        nombre: nuevoNombreLugar.trim(),
        direccion: nuevaDireccionLugar.trim(),
        localidad: nuevaLocalidadLugar,
        tipo: nuevoTipoLugar,
      });

      let comprobanteFallo = false;
      try {
        await subirComprobanteLugar(lugarCreado.id, nuevoComprobanteLugar);
      } catch {
        comprobanteFallo = true;
      }

      setLugares((previos) => [
        ...previos,
        { ...lugarCreado, nombre: lugarCreado.nombre || nuevoNombreLugar.trim(), direccion: lugarCreado.direccion || nuevaDireccionLugar.trim(), tipo: lugarCreado.tipo || nuevoTipoLugar, verificado: false },
      ]);

      if (comprobanteFallo) {
        showModal('Lugar creado', 'El lugar se creó pero no se pudo subir el comprobante. Volvé a intentarlo más tarde.', 'warning');
      } else {
        showModal('Solicitud Enviada', 'El nuevo lugar ha sido enviado a verificación.', 'success');
      }

      setNuevoNombreLugar('');
      setNuevaDireccionLugar('');
      setNuevoComprobanteLugar(null);
      const inputArchivo = document.getElementById('lugar-comprobante-input');
      if (inputArchivo) inputArchivo.value = '';
    } catch (error) {
      showModal('Error', error.message || 'No se pudo crear el lugar.', 'error');
    } finally {
      setEnviandoLugar(false);
    }
  };

  const handleLugarClick = (lugar) => {
    if (lugar.verificado) {
      setEstadisticaVisible(lugar.id);
      setSeccionActiva('estadisticas');
    }
  };

  const esPasado = (evento) => evento.fechaEvento && new Date(evento.fechaEvento) < new Date();

  const renderEstadisticas = () => {
    const lugarSel = lugaresAprobados.find((l) => l.id === estadisticaVisible);
    const delLugar = lugarSel ? eventos.filter((e) => e.lugarId === lugarSel.id) : eventos;
    const entradasOfrecidas = delLugar.reduce((total, e) => total + (e.entradasTotales || 0), 0);
    const nombre = lugarSel ? lugarSel.nombre : 'General';
    const tercera = lugarSel
      ? { valor: lugarSel.capacidad ?? '—', etiqueta: 'Capacidad' }
      : { valor: lugaresAprobados.length, etiqueta: 'Lugares verificados' };

    return (
      <div className="admin-panel__stats-content-wrapper">
        <div className="admin-panel__stats-grid">
          <div className="admin-panel__stat-card">
            <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#2a9d8f' }}> <i className="fas fa-calendar-check"></i> </div>
            <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{delLugar.length}</span> <span className="admin-panel__stat-card-label">Eventos</span> </div>
          </div>
          <div className="admin-panel__stat-card">
            <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#e76f51' }}> <i className="fas fa-ticket-alt"></i> </div>
            <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{entradasOfrecidas}</span> <span className="admin-panel__stat-card-label">Entradas ofrecidas</span> </div>
          </div>
          <div className="admin-panel__stat-card">
            <div className="admin-panel__stat-card-icon" style={{ backgroundColor: '#f4a261' }}> <i className="fas fa-users"></i> </div>
            <div className="admin-panel__stat-card-info"> <span className="admin-panel__stat-card-value">{tercera.valor}</span> <span className="admin-panel__stat-card-label">{tercera.etiqueta}</span> </div>
          </div>
        </div>
        <div className="admin-panel__chart-container">
          <h2><i className="fas fa-chart-bar"></i> Rendimiento de Ventas ({nombre})</h2>
          <p className="admin-panel__empty-message">Próximamente: ventas e ingresos por evento.</p>
        </div>
      </div>
    );
  };

  const navLink = (seccion, icono, texto) => (
    <a
      href="#"
      className={`admin-panel__nav-link ${seccionActiva === seccion ? 'admin-panel__nav-link--active' : ''}`}
      onClick={(e) => { e.preventDefault(); handleNavClick(seccion); }}
    >
      <i className={icono}></i> <span>{texto}</span>
    </a>
  );

  return (
    <div className="admin-panel">
      <div className="admin-panel__sidebar">
        <div className="admin-panel__profile">
          <div style={{ borderRadius: '50%', width: '80px', height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', margin: '0 auto' }}>
            <i className="fas fa-store"></i>
          </div>
          <h3>{lugarPrincipal ? lugarPrincipal.nombre : 'Mi panel'}</h3>
          <p>{lugarPrincipal ? lugarPrincipal.direccion : 'Todavía no cargaste ningún lugar'}</p>
        </div>
        <nav className="admin-panel__nav">
          {navLink('estadisticas', 'fas fa-chart-line', 'Estadísticas')}
          {navLink('eventos', 'fas fa-calendar-alt', 'Gestionar Eventos')}
          {navLink('escanear', 'fas fa-qrcode', 'Escanear Entradas')}
          {navLink('lugares', 'fas fa-map-marker-alt', 'Gestionar Lugares')}
          {navLink('configuracion', 'fas fa-cog', 'Configuración')}
        </nav>
        <div className="admin-panel__sidebar-footer">
          <Link to="/" className="admin-panel__return-link"> <i className="fas fa-sign-out-alt"></i> <span>Volver al Sitio</span> </Link>
        </div>
      </div>

      <div className="admin-panel__content">

        {/* Estadísticas */}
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
            {lugaresAprobados.map((lugar) => (
              <button
                key={lugar.id}
                className={`admin-panel__tab-button ${estadisticaVisible === lugar.id ? 'admin-panel__tab-button--active' : ''}`}
                onClick={() => setEstadisticaVisible(lugar.id)}
              >
                <i className="fas fa-map-marker-alt"></i> {lugar.nombre}
              </button>
            ))}
          </div>
          {renderEstadisticas()}
        </section>

        {/* Eventos */}
        <section id="section-events" className={`admin-panel__section ${seccionActiva === 'eventos' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header">
            <h1> <i className="fas fa-calendar-alt"></i> Tus Eventos </h1>
            <Link to="/crear-evento-boliche" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-plus"></i> Crear Nuevo Evento </Link>
          </div>

          <EstadoConsulta
            cargando={cargandoEventos && eventos.length === 0}
            error={errorEventos}
            vacio={!cargandoEventos && !errorEventos && eventos.length === 0}
            mensajeVacio="No tienes eventos activos."
            onReintentar={() => cargarEventos(0)}
            textoCarga="Cargando tus eventos…"
          />

          <div className="admin-panel__card-grid">
            {eventos.map((evento) => {
              const total = evento.entradasTotales || 0;
              const vendidas = Math.max(0, total - (evento.entradasDisponibles || 0));
              const pasado = esPasado(evento);
              return (
                <article className="admin-panel__card" key={evento.id}>
                  <div className="card__header">
                    <h3 className="card__title">{evento.titulo}</h3>
                    <span className={`card__status ${pasado ? 'card__status--inactive' : 'card__status--active'}`}>
                      {pasado ? 'Pasado' : 'Activo'}
                    </span>
                  </div>
                  <div className="card__body">
                    <div className="card__info-item">
                      <i className="fas fa-map-marker-alt"></i>
                      <span>{evento.lugarNombre}</span>
                    </div>
                    <div className="card__info-item">
                      <i className="fas fa-calendar"></i>
                      <span>{formatearFechaEvento(evento.fechaEvento, evento.horaEvento)}</span>
                    </div>
                    <div className="card__info-item">
                      <i className="fas fa-ticket-alt"></i>
                      <span>{total > 0 ? `${vendidas} / ${total}` : 'Sin cupo definido'}</span>
                    </div>
                  </div>
                  <div className="card__actions">
                    <Link to={`/editar-evento/${evento.id}`} className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--edit" title="Editar" aria-label="Editar">
                      <i className="fas fa-pencil-alt"></i>
                    </Link>
                    <button
                      className="admin-panel__btn admin-panel__btn--icon admin-panel__btn--delete"
                      title="Eliminar"
                      aria-label="Eliminar"
                      onClick={() => handleEliminarEvento(evento)}
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {paginaEventos + 1 < totalPaginasEventos && (
            <div className="admin-panel__form-actions">
              <button
                type="button"
                className="admin-panel__btn admin-panel__btn--secondary"
                disabled={cargandoEventos}
                onClick={() => cargarEventos(paginaEventos + 1)}
              >
                Ver más eventos
              </button>
            </div>
          )}
        </section>

        {/* Escanear entradas */}
        <section id="section-scan" className={`admin-panel__section ${seccionActiva === 'escanear' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header">
            <h1> <i className="fas fa-qrcode"></i> Validar Entradas (Escaner QR) </h1>
          </div>
          <div className="admin-panel__scan-container">
            <p>Próximamente: validación de entradas con QR</p>
            <button
              type="button"
              disabled
              className="admin-panel__btn admin-panel__btn--primary admin-panel__btn--scan"
            >
              <i className="fas fa-camera"></i> Escanear entrada
            </button>
          </div>
        </section>

        {/* Gestionar lugares */}
        <section id="section-places" className={`admin-panel__section ${seccionActiva === 'lugares' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header">
            <h1> <i className="fas fa-map-marker-alt"></i> Gestionar Lugares </h1>
          </div>

          <form className="admin-panel__form" onSubmit={handleLugarFormSubmit}>
            <div className="admin-panel__form-section">
              <h2> <i className="fas fa-plus-circle"></i> Agregar Nuevo Lugar a Verificar </h2>
              <p className="form-hint" style={{ margin: '-20px 0 20px 0', fontSize: '0.9rem', color: 'var(--texto-secundario)' }}>
                Agrega un nuevo establecimiento. Será verificado antes de poder crear eventos en él.
              </p>

              <div className="admin-panel__form-group">
                <label htmlFor="lugar-nombre">Nombre del Lugar *</label>
                <input
                  type="text"
                  id="lugar-nombre"
                  placeholder="Ej: Salón El Sol"
                  value={nuevoNombreLugar}
                  onChange={(e) => setNuevoNombreLugar(e.target.value)}
                  required
                />
              </div>

              <div className="admin-panel__form-group">
                <label htmlFor="lugar-direccion">Dirección Completa del Lugar *</label>
                <input
                  type="text"
                  id="lugar-direccion"
                  placeholder="Ej: Av. Siempreviva 742"
                  value={nuevaDireccionLugar}
                  onChange={(e) => setNuevaDireccionLugar(e.target.value)}
                  required
                />
              </div>

              <div className="admin-panel__form-group">
                <label htmlFor="lugar-localidad">Localidad *</label>
                <select
                  id="lugar-localidad"
                  value={nuevaLocalidadLugar}
                  onChange={(e) => setNuevaLocalidadLugar(e.target.value)}
                  required
                >
                  {LOCALIDADES.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="admin-panel__form-group">
                <label htmlFor="lugar-tipo">Tipo de Lugar *</label>
                <select
                  id="lugar-tipo"
                  value={nuevoTipoLugar}
                  onChange={(e) => setNuevoTipoLugar(e.target.value)}
                  required
                >
                  {TIPOS_LUGAR.map((tipo) => (
                    <option key={tipo} value={tipo}>{etiquetaTipo(tipo)}</option>
                  ))}
                </select>
              </div>

              <div className="admin-panel__form-group">
                <label htmlFor="lugar-comprobante-input" className="file-upload-button">
                  <i className="fas fa-file-upload"></i>
                  {nuevoComprobanteLugar ? 'Comprobante Cargado' : 'Subir Comprobante de Domicilio *'}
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
                {nuevoComprobanteLugar && (
                  <div className="file-name-preview">
                    <i className="fas fa-file-alt"></i> {nuevoComprobanteLugar.name}
                  </div>
                )}
                <p className="form-hint">
                  Boleta de servicio (luz, agua) o habilitación (PDF, JPG, PNG).
                </p>
              </div>
              <div className="admin-panel__form-actions" style={{ borderTop: 'none', paddingTop: '10px' }}>
                <button type="submit" className="admin-panel__btn admin-panel__btn--primary" disabled={enviandoLugar}>
                  <i className="fas fa-paper-plane"></i> Enviar a Verificación
                </button>
              </div>
            </div>
          </form>

          <div className="admin-panel__form-section" style={{ marginTop: '2rem' }}>
            <h2> <i className="fas fa-check-circle"></i> Lugares </h2>
            <EstadoConsulta
              cargando={cargandoLugares}
              error={errorLugares}
              vacio={!cargandoLugares && !errorLugares && lugares.length === 0}
              mensajeVacio="No tienes lugares registrados."
              onReintentar={cargarLugares}
              textoCarga="Cargando tus lugares…"
            />
            <div className="admin-panel__card-grid">
              {lugares.map((lugar) => (
                <article
                  key={lugar.id}
                  className={`admin-panel__card ${lugar.verificado ? 'admin-panel__card--clickable' : ''}`}
                  onClick={() => handleLugarClick(lugar)}
                  title={lugar.verificado ? 'Ver estadísticas de este lugar' : 'Este lugar está pendiente de aprobación'}
                >
                  <div className="card__header">
                    <h3 className="card__title">{lugar.nombre}</h3>
                    <span className={`card__status ${lugar.verificado ? 'card__status--active' : 'card__status--pending'}`}>
                      {lugar.verificado ? 'Verificado' : 'Pendiente'}
                    </span>
                  </div>
                  <div className="card__body">
                    <div className="card__info-item">
                      <i className="fas fa-map-marker-alt"></i>
                      <span>{lugar.direccion}</span>
                    </div>
                    {lugar.tipo && (
                      <div className="card__info-item">
                        <i className="fas fa-tag"></i>
                        <span>{etiquetaTipo(lugar.tipo)}</span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Configuración */}
        <section id="section-config" className={`admin-panel__section ${seccionActiva === 'configuracion' ? 'admin-panel__section--active' : ''}`}>
          <div className="admin-panel__header"> <h1><i className="fas fa-cog"></i> Configuración</h1> </div>
          <p className="admin-panel__empty-message">
            Próximamente: edición del perfil del boliche, contacto y seguridad desde este panel.
          </p>
        </section>
      </div>
    </div>
  );
}

export default VistaAdminBoliche;
