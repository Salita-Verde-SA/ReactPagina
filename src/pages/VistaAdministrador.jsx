import { useEffect, useState, useContext, useCallback } from 'react';
import { ModalContext } from '../context/ModalContext';
import EstadoConsulta from '../components/EstadoConsulta';
import { lugaresPendientes, ubicacionesPendientes, verificarLugar, verificarUbicacionLugar } from '../services/lugaresService';
import { lugaresData } from '../utils/catalogos';
import { LOCALIDADES } from '../utils/localidades';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import Boton from '../components/ui/Boton';
import Insignia from '../components/ui/Insignia';
import Icono from '../components/ui/Icono';
import EstadoVacio from '../components/ui/EstadoVacio';
import Campo from '../components/ui/Campo';

import '../css/paginas/admin.css';
import { TEXTOS } from '../utils/textos';

const SECCIONES = [
  { valor: 'pendientes', etiqueta: 'Pendientes' },
  { valor: 'ubicaciones', etiqueta: 'Ubicaciones pendientes' },
  { valor: 'users', etiqueta: 'Usuarios' },
  { valor: 'lugares', etiqueta: 'Aprobados' },
  { valor: 'stats', etiqueta: 'Estadísticas' },
  { valor: 'settings', etiqueta: 'Configuración' },
];

const PROXIMAMENTE = {
  users: { titulo: 'Gestión de usuarios', icono: 'amigos', texto: 'Próximamente: buscar, bloquear y administrar usuarios.' },
  lugares: { titulo: 'Lugares aprobados', icono: 'ok', texto: 'Próximamente: listado y gestión de los lugares ya verificados.' },
  stats: { titulo: 'Estadísticas generales', icono: 'grafico', texto: 'Próximamente: métricas de la plataforma.' },
  settings: { titulo: 'Configuración del sitio', icono: 'ajustes', texto: 'Próximamente: ajustes generales de la plataforma.' },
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
  // Ubicación que el ADMIN confirma al verificar: dirección normalizada y enlace del mapa (o "lat, lng") por lugar
  const [ubicacion, setUbicacion] = useState({});
  const [errorUbicacion, setErrorUbicacion] = useState({});
  const [sinUbicacion, setSinUbicacion] = useState([]);
  const [cargandoUbicaciones, setCargandoUbicaciones] = useState(true);
  const [errorUbicaciones, setErrorUbicaciones] = useState(null);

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

  const cargarUbicaciones = useCallback(() => {
    setCargandoUbicaciones(true);
    setErrorUbicaciones(null);
    return ubicacionesPendientes(0)
      .then((datos) => setSinUbicacion(datos?.contenido || []))
      .catch((e) => setErrorUbicaciones(e.message || 'No se pudieron cargar las ubicaciones pendientes.'))
      .finally(() => setCargandoUbicaciones(false));
  }, []);

  useEffect(() => {
    cargarUbicaciones();
  }, [cargarUbicaciones]);

  const campoUbicacion = (id, campo) => (e) => setUbicacion((previas) => ({ ...previas, [id]: { ...previas[id], [campo]: e.target.value } }));
  const cuerpoUbicacion = (id) => {
    const { direccionNormalizada = '', enlaceMapa = '' } = ubicacion[id] ?? {};
    return enlaceMapa.trim() ? { enlaceMapa: enlaceMapa.trim(), ...(direccionNormalizada.trim() ? { direccionNormalizada: direccionNormalizada.trim() } : {}) } : null;
  };

  const handleConfirmarUbicacion = async (lugar) => {
    const cuerpo = cuerpoUbicacion(lugar.id);
    if (!cuerpo) {
      setErrorUbicacion((previos) => ({ ...previos, [lugar.id]: 'Pegá el enlace completo del mapa o las coordenadas.' }));
      return;
    }
    setVerificando(lugar.id);
    try {
      await verificarUbicacionLugar(lugar.id, cuerpo);
      setSinUbicacion((previos) => previos.filter((l) => l.id !== lugar.id));
      setErrorUbicacion((previos) => ({ ...previos, [lugar.id]: null }));
      showModal('Ubicación verificada', `Confirmaste dónde queda "${lugar.nombre}".`, 'success');
    } catch (e) {
      setErrorUbicacion((previos) => ({ ...previos, [lugar.id]: e.datos?.campos?.enlaceMapa || e.message || 'No se pudo verificar la ubicación.' }));
    } finally {
      setVerificando(null);
    }
  };

  const handleVerificar = async (lugar) => {
    if (verificando) return;
    setVerificando(lugar.id);
    try {
      const cuerpo = cuerpoUbicacion(lugar.id);
      if (cuerpo) await verificarLugar(lugar.id, cuerpo);
      else await verificarLugar(lugar.id);
      setLugares((previos) => previos.filter((l) => l.id !== lugar.id));
      setErrorUbicacion((previos) => ({ ...previos, [lugar.id]: null }));
      if (!cuerpo) cargarUbicaciones();
      showModal('Lugar verificado', `"${lugar.nombre}" ya puede publicar eventos.`, 'success');
    } catch (e) {
      const motivo = e.datos?.campos?.enlaceMapa;
      if (motivo) setErrorUbicacion((previos) => ({ ...previos, [lugar.id]: motivo }));
      else showModal(TEXTOS.errorTitulo, e.message || 'No se pudo verificar el lugar.', 'error');
    } finally {
      setVerificando(null);
    }
  };

  const seccion = (id) => ({
    id: `section-${id}`,
    hidden: seccionActiva !== id,
    className: `admin-seccion general-admin__section ${seccionActiva === id ? 'general-admin__section--active' : ''}`,
  });

  return (
    <div className="ui-pagina admin">
      <CabeceraPagina
        titulo="Administración general"
        subtitulo="Control total del sitio."
        volverA="/"
        volverTexto="Volver al sitio"
      />
      <Segmentado etiqueta="Secciones de administración" opciones={SECCIONES} valor={seccionActiva} onCambio={setSeccionActiva} />

      {/* Lugares pendientes de verificación */}
      <section {...seccion('pendientes')}>
        <SeccionCabecera titulo="Lugares pendientes de verificación" subtitulo="Revisá los datos antes de aprobar cada lugar." />

        <EstadoConsulta
          cargando={cargando && lugares.length === 0}
          error={error}
          vacio={!cargando && !error && lugares.length === 0}
          mensajeVacio="No hay lugares pendientes de verificación."
          onReintentar={() => cargar(0)}
          textoCarga="Cargando lugares pendientes…"
        />

        <ul className="admin-lista">
          {lugares.map((lugar) => (
            <li key={lugar.id}>
              <article className="admin-fila">
                <div className="admin-fila__info">
                  <div className="admin-fila__titulo">
                    <h3>{lugar.nombre}</h3>
                    <Insignia>{etiquetaTipo(lugar.tipo)}</Insignia>
                  </div>
                  <p>
                    <Icono nombre="pin" />
                    <span>{lugar.direccion}{lugar.localidad ? `, ${etiquetaLocalidad(lugar.localidad)}` : ''}</span>
                  </p>
                  {lugar.email && (
                    <p>
                      <Icono nombre="correo" />
                      <a href={`mailto:${lugar.email}`}>{lugar.email}</a>
                    </p>
                  )}
                  {lugar.telefono && (
                    <p>
                      <Icono nombre="telefono" />
                      <a href={`tel:${lugar.telefono}`}>{lugar.telefono}</a>
                    </p>
                  )}
                  <div className="admin-fila__ubicacion">
                    <Campo etiqueta="Dirección normalizada (opcional)" id={`dir-${lugar.id}`} value={ubicacion[lugar.id]?.direccionNormalizada ?? ''} onChange={campoUbicacion(lugar.id, 'direccionNormalizada')} maxLength={200} />
                    <Campo etiqueta="Pegá el enlace del mapa o las coordenadas" id={`mapa-${lugar.id}`} placeholder="https://www.google.com/maps/@-32.88,-68.84,17z o -32.88, -68.84" value={ubicacion[lugar.id]?.enlaceMapa ?? ''} onChange={campoUbicacion(lugar.id, 'enlaceMapa')} error={errorUbicacion[lugar.id]} />
                  </div>
                </div>
                <Boton variante="secundario" disabled={verificando === lugar.id} onClick={() => handleVerificar(lugar)}>
                  <Icono nombre="check" /> Verificar
                </Boton>
              </article>
            </li>
          ))}
        </ul>

        {pagina + 1 < totalPaginas && (
          <Boton variante="secundario" disabled={cargando} onClick={() => cargar(pagina + 1)}>
            Ver más
          </Boton>
        )}
      </section>

      {/* Lugares verificados con la ubicación sin confirmar o invalidada por un cambio de dirección */}
      <section {...seccion('ubicaciones')}>
        <SeccionCabecera titulo="Ubicaciones pendientes" subtitulo="Lugares verificados cuya ubicación falta confirmar o cambió." />
        <EstadoConsulta
          cargando={cargandoUbicaciones && sinUbicacion.length === 0}
          error={errorUbicaciones}
          vacio={!cargandoUbicaciones && !errorUbicaciones && sinUbicacion.length === 0}
          mensajeVacio="No hay ubicaciones pendientes."
          onReintentar={cargarUbicaciones}
          textoCarga="Cargando ubicaciones pendientes…"
        />
        <ul className="admin-lista">
          {sinUbicacion.map((lugar) => (
            <li key={lugar.id}>
              <article className="admin-fila">
                <div className="admin-fila__info">
                  <div className="admin-fila__titulo">
                    <h3>{lugar.nombre}</h3>
                    <Insignia>{etiquetaTipo(lugar.tipo)}</Insignia>
                  </div>
                  <p>
                    <Icono nombre="pin" />
                    <span>{lugar.direccion}{lugar.localidad ? `, ${etiquetaLocalidad(lugar.localidad)}` : ''}</span>
                  </p>
                  <div className="admin-fila__ubicacion">
                    <Campo etiqueta="Dirección normalizada (opcional)" id={`ub-dir-${lugar.id}`} value={ubicacion[lugar.id]?.direccionNormalizada ?? ''} onChange={campoUbicacion(lugar.id, 'direccionNormalizada')} maxLength={200} />
                    <Campo etiqueta="Pegá el enlace del mapa o las coordenadas" id={`ub-mapa-${lugar.id}`} value={ubicacion[lugar.id]?.enlaceMapa ?? ''} onChange={campoUbicacion(lugar.id, 'enlaceMapa')} error={errorUbicacion[lugar.id]} />
                  </div>
                </div>
                <Boton variante="secundario" disabled={verificando === lugar.id} onClick={() => handleConfirmarUbicacion(lugar)}>
                  <Icono nombre="check" /> Confirmar ubicación
                </Boton>
              </article>
            </li>
          ))}
        </ul>
      </section>

      {/* Secciones todavía sin funcionalidad */}
      {Object.entries(PROXIMAMENTE).map(([id, datos]) => (
        <section key={id} {...seccion(id)}>
          <SeccionCabecera titulo={datos.titulo} />
          <EstadoVacio icono={datos.icono} insignia={<Insignia>Próximamente</Insignia>} texto={datos.texto} />
        </section>
      ))}
    </div>
  );
};

export default VistaAdministrador;
