import { useEffect, useState, useContext, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import EstadoConsulta from '../components/EstadoConsulta';
import { lugaresPendientes, verificarLugar } from '../services/lugaresService';
import { lugaresData } from '../utils/catalogos';
import { LOCALIDADES } from '../context/LocalidadContext';

import '../css/AdminDeveloper/VistaAdmin.css';
import '../css/variables-globales.css';

const SECCIONES = [
  { id: 'pendientes', icono: 'fas fa-hourglass-half', texto: 'Lugares Pendientes' },
  { id: 'users', icono: 'fas fa-users-cog', texto: 'Gestionar Usuarios' },
  { id: 'lugares', icono: 'fas fa-check-circle', texto: 'Lugares Aprobados' },
  { id: 'stats', icono: 'fas fa-chart-line', texto: 'Estadísticas' },
  { id: 'settings', icono: 'fas fa-sliders-h', texto: 'Configuración' },
];

const PROXIMAMENTE = {
  users: { titulo: 'Gestión de Usuarios', icono: 'fas fa-users-cog', texto: 'Próximamente: buscar, bloquear y administrar usuarios.' },
  lugares: { titulo: 'Lugares Aprobados', icono: 'fas fa-check-circle', texto: 'Próximamente: listado y gestión de los lugares ya verificados.' },
  stats: { titulo: 'Estadísticas Generales', icono: 'fas fa-chart-line', texto: 'Próximamente: métricas de la plataforma.' },
  settings: { titulo: 'Configuración del Sitio', icono: 'fas fa-sliders-h', texto: 'Próximamente: ajustes generales de la plataforma.' },
};

const etiquetaTipo = (tipo) => lugaresData.find((l) => l.tipoLugar === tipo)?.alt || tipo;
const etiquetaLocalidad = (id) => LOCALIDADES.find((l) => l.id === id)?.nombre || id;

const VistaAdministrador = () => {
  const { showModal } = useContext(ModalContext);
  const [seccionActiva, setSeccionActiva] = useState('pendientes');

  const [lugares, setLugares] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [verificando, setVerificando] = useState(null);

  const cargar = useCallback((numeroPagina = 0) => {
    setCargando(true);
    setError(null);
    return lugaresPendientes(numeroPagina)
      .then((datos) => {
        const items = datos?.contenido || [];
        setLugares((previos) => (numeroPagina === 0 ? items : [...previos, ...items]));
        setPagina(datos?.pagina ?? numeroPagina);
        setTotalPaginas(datos?.totalPaginas ?? 0);
      })
      .catch((e) => setError(e.message || 'No se pudieron cargar los lugares pendientes.'))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar(0);
  }, [cargar]);

  const handleVerificar = async (lugar) => {
    if (verificando) return;
    setVerificando(lugar.id);
    try {
      await verificarLugar(lugar.id);
      setLugares((previos) => previos.filter((l) => l.id !== lugar.id));
      showModal('Lugar verificado', `"${lugar.nombre}" ya puede publicar eventos.`, 'success');
    } catch (e) {
      showModal('Error', e.message || 'No se pudo verificar el lugar.', 'error');
    } finally {
      setVerificando(null);
    }
  };

  const claseSeccion = (id) => `general-admin__section ${seccionActiva === id ? 'general-admin__section--active' : ''}`;

  return (
    <div className="general-admin">
      <aside className="general-admin__sidebar">
        <div className="general-admin__profile">
          <h3>Admin General</h3>
          <p>Control Total del Sitio</p>
        </div>
        <nav className="general-admin__nav">
          {SECCIONES.map((seccion) => (
            <a
              key={seccion.id}
              href="#"
              className={`general-admin__nav-link ${seccionActiva === seccion.id ? 'general-admin__nav-link--active' : ''}`}
              onClick={(e) => { e.preventDefault(); setSeccionActiva(seccion.id); }}
            >
              <i className={seccion.icono}></i>
              <span>{seccion.texto}</span>
            </a>
          ))}
        </nav>
        <div className="general-admin__sidebar-footer">
          <Link to="/" className="general-admin__return-link">
            <i className="fas fa-sign-out-alt"></i>
            <span>Volver al Sitio</span>
          </Link>
        </div>
      </aside>

      <main className="general-admin__content">

        {/* Lugares pendientes de verificación */}
        <section id="section-pendientes" className={claseSeccion('pendientes')}>
          <div className="general-admin__header">
            <h1><i className="fas fa-hourglass-half"></i> Lugares Pendientes de Verificación</h1>
          </div>

          <EstadoConsulta
            cargando={cargando && lugares.length === 0}
            error={error}
            vacio={!cargando && !error && lugares.length === 0}
            mensajeVacio="No hay lugares pendientes de verificación."
            onReintentar={() => cargar(0)}
            textoCarga="Cargando lugares pendientes…"
          />

          <div className="general-admin__card-grid">
            {lugares.map((lugar) => (
              <article className="general-admin__card" key={lugar.id}>
                <div className="card__header">
                  <h3 className="card__title">{lugar.nombre}</h3>
                  <span className="card__status card__status--pending">{etiquetaTipo(lugar.tipo)}</span>
                </div>
                <div className="card__body">
                  <div className="card__info-item">
                    <i className="fas fa-map-marker-alt"></i>
                    <span>{lugar.direccion}{lugar.localidad ? `, ${etiquetaLocalidad(lugar.localidad)}` : ''}</span>
                  </div>
                  {lugar.email && (
                    <div className="card__info-item">
                      <i className="fas fa-envelope"></i>
                      <a href={`mailto:${lugar.email}`}>{lugar.email}</a>
                    </div>
                  )}
                  {lugar.telefono && (
                    <div className="card__info-item">
                      <i className="fas fa-phone"></i>
                      <a href={`tel:${lugar.telefono}`}>{lugar.telefono}</a>
                    </div>
                  )}
                </div>
                <div className="card__actions">
                  <button
                    className="general-admin__btn general-admin__btn--approve"
                    title="Verificar"
                    disabled={verificando === lugar.id}
                    onClick={() => handleVerificar(lugar)}
                  >
                    <i className="fas fa-check"></i> Verificar
                  </button>
                </div>
              </article>
            ))}
          </div>

          {pagina + 1 < totalPaginas && (
            <div className="general-admin__header">
              <button
                type="button"
                className="general-admin__btn general-admin__btn--secondary"
                disabled={cargando}
                onClick={() => cargar(pagina + 1)}
              >
                Ver más
              </button>
            </div>
          )}
        </section>

        {/* Secciones todavía sin funcionalidad */}
        {Object.entries(PROXIMAMENTE).map(([id, datos]) => (
          <section key={id} id={`section-${id}`} className={claseSeccion(id)}>
            <div className="general-admin__header">
              <h1><i className={datos.icono}></i> {datos.titulo}</h1>
            </div>
            <p className="admin-panel__empty-message">{datos.texto}</p>
          </section>
        ))}
      </main>
    </div>
  );
};

export default VistaAdministrador;
