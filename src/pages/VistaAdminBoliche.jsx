import { useState, useContext, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../hooks/useAuth';
import { LOCALIDADES } from '../utils/localidades';
import EstadoConsulta from '../components/EstadoConsulta';
import { misEventos, eliminarEvento } from '../services/eventosService';
import { misLugares, crearLugar, subirComprobanteLugar } from '../services/lugaresService';
import { lugaresData, TIPOS_LUGAR } from '../utils/catalogos';
import { formatearFechaEvento, urlPortada } from '../utils/imagenes';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import Boton from '../components/ui/Boton';
import BotonCircular from '../components/ui/BotonCircular';
import Campo from '../components/ui/Campo';
import CampoArchivo from '../components/ui/CampoArchivo';
import FilaVideoLugar from '../components/lugar/FilaVideoLugar';
import Icono from '../components/ui/Icono';
import Insignia from '../components/ui/Insignia';
import Spinner from '../components/ui/Spinner';
import { textoDeError, TEXTOS } from '../utils/textos';

import '../css/paginas/gerente.css';

const TAMANIO_PAGINA_EVENTOS = 50;

const SECCION_POR_ID = { stats: 'estadisticas', events: 'eventos', scan: 'escanear', places: 'lugares', config: 'configuracion' };

const etiquetaTipo = (tipo) => lugaresData.find((l) => l.tipoLugar === tipo)?.alt || tipo;

function VistaAdminBoliche() {
  const { showModal } = useContext(ModalContext);
  const { usuario } = useAuth();
  const navigate = useNavigate();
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
      .catch((error) => setErrorLugares(textoDeError(error, 'No se pudieron cargar tus lugares.')))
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
      .catch((error) => setErrorEventos(textoDeError(error, 'No se pudieron cargar tus eventos.')))
      .finally(() => setCargandoEventos(false));
  }, []);

  useEffect(() => {
    cargarLugares();
    cargarEventos(0);
  }, [cargarLugares, cargarEventos]);

  const lugaresAprobados = lugares.filter((l) => l.verificado);
  const lugarPrincipal = lugaresAprobados[0] || lugares[0] || null;

  const handleEliminarEvento = (evento) => {
    const borrador = evento.estado === 'BORRADOR';
    const nombre = evento.titulo || 'este borrador';
    showModal(borrador ? 'Descartar borrador' : 'Confirmar eliminación', borrador ? `¿Descartar "${nombre}"? Se borran también sus fotos.` : `¿Eliminar "${nombre}"?`, 'danger', async () => {
      try {
        await eliminarEvento(evento.id);
        setEventos((previos) => previos.filter((e) => e.id !== evento.id));
        showModal(borrador ? 'Borrador descartado' : 'Evento eliminado', borrador ? `"${nombre}" se descartó.` : `"${nombre}" ha sido eliminado.`, 'info');
      } catch (error) {
        showModal(TEXTOS.errorTitulo, error.message || 'No se pudo eliminar el evento.', 'error');
      }
    });
  };

  const handleLugarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) { return; }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      showModal('Archivo inválido', 'Subí una imagen (JPG, PNG) o un PDF.', 'error');
      e.target.value = null;
      return;
    }
    setNuevoComprobanteLugar(file);
  };

  const handleLugarFormSubmit = async (e) => {
    e.preventDefault();
    if (enviandoLugar) return;

    if (!nuevoNombreLugar.trim() || !nuevaDireccionLugar.trim() || !nuevoComprobanteLugar) {
      showModal('Campos incompletos', 'Completá nombre, dirección, tipo, localidad y comprobante.', 'warning');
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

      // El alta es corta: logo, fotos, géneros y horarios se completan en la página del lugar
      const irAlLugar = () => navigate(`/gerente/lugares/${lugarCreado.id}`);
      if (comprobanteFallo) {
        showModal('Lugar creado', 'El lugar se creó pero no se pudo subir el comprobante. Volvé a intentarlo más tarde.', 'warning', irAlLugar);
      } else {
        showModal('Solicitud Enviada', 'El nuevo lugar fue enviado a verificación.', 'success', irAlLugar);
      }

      setNuevoNombreLugar('');
      setNuevaDireccionLugar('');
      setNuevoComprobanteLugar(null);
      const inputArchivo = document.getElementById('lugar-comprobante-input');
      if (inputArchivo) inputArchivo.value = '';
    } catch (error) {
      showModal(TEXTOS.errorTitulo, error.message || 'No se pudo crear el lugar.', 'error');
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
    const metricas = [
      { valor: delLugar.length, etiqueta: 'Eventos', icono: 'calendario' },
      { valor: entradasOfrecidas, etiqueta: 'Entradas ofrecidas', icono: 'ticket' },
      { valor: tercera.valor, etiqueta: tercera.etiqueta, icono: 'amigos' },
    ];

    return (
      <div className="gerente-stack">
        <Segmentado
          etiqueta="Estadísticas por lugar"
          valor={estadisticaVisible}
          onCambio={setEstadisticaVisible}
          opciones={[
            { valor: 'general', etiqueta: 'General' },
            ...lugaresAprobados.map((lugar) => ({ valor: lugar.id, etiqueta: lugar.nombre })),
          ]}
        />
        <ul className="gerente-metricas">
          {metricas.map((metrica) => (
            <li key={metrica.etiqueta} className="gerente-metrica">
              <span className="gerente-metrica__icono"><Icono nombre={metrica.icono} /></span>
              <span className="gerente-metrica__valor">{metrica.valor}</span>
              <span className="gerente-metrica__etiqueta">{metrica.etiqueta}</span>
            </li>
          ))}
        </ul>
        <section className="gerente-panel" aria-labelledby="gerente-ventas">
          <SeccionCabecera id="gerente-ventas" titulo={`Rendimiento de ventas (${nombre})`} />
          <p className="gerente-vacio">Próximamente: ventas e ingresos por evento.</p>
        </section>
      </div>
    );
  };

  const secciones = [
    { valor: 'estadisticas', etiqueta: 'Estadísticas' },
    { valor: 'eventos', etiqueta: 'Eventos' },
    { valor: 'escanear', etiqueta: 'Escanear entradas' },
    { valor: 'lugares', etiqueta: 'Lugares' },
    { valor: 'configuracion', etiqueta: 'Configuración' },
  ];
  const seccion = (id) => ({ id: `section-${id}`, hidden: seccionActiva !== SECCION_POR_ID[id] });

  return (
    <div className="ui-pagina gerente">
      <CabeceraPagina
        titulo={lugarPrincipal ? lugarPrincipal.nombre : 'Mi panel'}
        subtitulo={lugarPrincipal ? lugarPrincipal.direccion : 'Todavía no cargaste ningún lugar'}
        volverA="/"
        volverTexto="Volver al sitio"
        acciones={
          <Boton variante="secundario" to="/crear-evento">
            <Icono nombre="mas" /> Crear evento
          </Boton>
        }
      />
      <Segmentado etiqueta="Secciones del panel" opciones={secciones} valor={seccionActiva} onCambio={setSeccionActiva} />

      {/* Estadísticas */}
      <section {...seccion('stats')} className="gerente-seccion">
        {renderEstadisticas()}
      </section>

      {/* Eventos */}
      <section {...seccion('events')} className="gerente-seccion">
        <SeccionCabecera titulo="Tus eventos" />

        <EstadoConsulta
          cargando={cargandoEventos && eventos.length === 0}
          error={errorEventos}
          vacio={!cargandoEventos && !errorEventos && eventos.length === 0}
          mensajeVacio="No tenés eventos activos."
          onReintentar={() => cargarEventos(0)}
          textoCarga="Cargando tus eventos…"
        />

        <ul className="gerente-lista">
          {eventos.map((evento) => {
            const total = evento.entradasTotales || 0;
            const vendidas = Math.max(0, total - (evento.entradasDisponibles || 0));
            const pasado = esPasado(evento);
            const borrador = evento.estado === 'BORRADOR';
            return (
              <li className="gerente-fila" key={evento.id}>
                <img className="gerente-fila__foto" src={urlPortada(evento)} alt={evento.titulo || 'Borrador sin título'} />
                <div className="gerente-fila__info">
                  <h3>{evento.titulo || 'Sin título'}</h3>
                  <p>{evento.lugarNombre}{evento.fechaEvento ? ` · ${formatearFechaEvento(evento.fechaEvento, evento.horaEvento)}` : ''}</p>
                  {!borrador && <p>{total > 0 ? `${vendidas} / ${total} entradas` : 'Sin cupo definido'}</p>}
                </div>
                <Insignia variante={borrador || pasado ? undefined : 'verificado'}>{borrador ? 'Borrador' : pasado ? 'Pasado' : 'Activo'}</Insignia>
                <div className="gerente-fila__acciones">
                  {borrador ? (
                    <>
                      <Boton variante="secundario" to={`/editar-evento/${evento.id}`} aria-label={`Continuar ${evento.titulo || 'borrador'}`}>Continuar</Boton>
                      <Boton variante="fantasma" onClick={() => handleEliminarEvento(evento)} aria-label={`Descartar ${evento.titulo || 'borrador'}`}>Descartar</Boton>
                    </>
                  ) : (
                    <>
                      <Link to={`/editar-evento/${evento.id}`} className="ui-circular ui-circular--sm" aria-label={`Editar ${evento.titulo}`}>
                        <Icono nombre="editar" />
                      </Link>
                      <BotonCircular etiqueta={`Eliminar ${evento.titulo}`} icono="papelera" tamanio="sm" onClick={() => handleEliminarEvento(evento)} />
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {paginaEventos + 1 < totalPaginasEventos && (
          <Boton variante="secundario" disabled={cargandoEventos} onClick={() => cargarEventos(paginaEventos + 1)}>
            Ver más eventos
          </Boton>
        )}
      </section>

      {/* Escanear entradas */}
      <section {...seccion('scan')} className="gerente-seccion">
        <SeccionCabecera titulo="Validar entradas (escáner QR)" />
        <div className="gerente-panel">
          <p className="gerente-vacio">Próximamente: validación de entradas con QR</p>
          <Boton variante="secundario" disabled>
            <Icono nombre="camara" /> Escanear entrada
          </Boton>
        </div>
      </section>

      {/* Gestionar lugares */}
      <section {...seccion('places')} className="gerente-seccion">
        <form className="gerente-form" onSubmit={handleLugarFormSubmit} noValidate>
          <SeccionCabecera titulo="Agregar un lugar" subtitulo="Será verificado antes de poder crear eventos en él." />
          <Campo
            etiqueta="Nombre del lugar"
            id="lugar-nombre"
            placeholder="Ej: Salón El Sol"
            value={nuevoNombreLugar}
            onChange={(e) => setNuevoNombreLugar(e.target.value)}
            required
          />
          <Campo
            etiqueta="Dirección completa del lugar"
            id="lugar-direccion"
            placeholder="Ej: Av. Siempreviva 742"
            value={nuevaDireccionLugar}
            onChange={(e) => setNuevaDireccionLugar(e.target.value)}
            required
          />
          <Campo etiqueta="Localidad" id="lugar-localidad" as="select" value={nuevaLocalidadLugar} onChange={(e) => setNuevaLocalidadLugar(e.target.value)} required>
            {LOCALIDADES.map((loc) => (
              <option key={loc.id} value={loc.id}>{loc.nombre}</option>
            ))}
          </Campo>
          <Campo etiqueta="Tipo de lugar" id="lugar-tipo" as="select" value={nuevoTipoLugar} onChange={(e) => setNuevoTipoLugar(e.target.value)} required>
            {TIPOS_LUGAR.map((tipo) => (
              <option key={tipo} value={tipo}>{etiquetaTipo(tipo)}</option>
            ))}
          </Campo>
          <CampoArchivo
            etiqueta="Comprobante de domicilio"
            icono="documento"
            textoAccion="Subir comprobante de domicilio"
            nombreArchivo={nuevoComprobanteLugar ? nuevoComprobanteLugar.name : undefined}
            id="lugar-comprobante-input"
            name="comprobanteLugar"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleLugarFileChange}
            ayuda="Boleta de servicio (luz, agua) o habilitación (PDF, JPG, PNG)."
          />
          <div>
            <Boton variante="primario" type="submit" disabled={enviandoLugar} aria-busy={enviandoLugar || undefined}>
              {enviandoLugar ? <Spinner decorativo tamanio="sm" /> : <Icono nombre="enviar" />} Enviar a verificación
            </Boton>
          </div>
        </form>

        <div className="gerente-stack">
          <SeccionCabecera titulo="Lugares" />
          <EstadoConsulta
            cargando={cargandoLugares}
            error={errorLugares}
            vacio={!cargandoLugares && !errorLugares && lugares.length === 0}
            mensajeVacio="No tenés lugares registrados."
            onReintentar={cargarLugares}
            textoCarga="Cargando tus lugares…"
          />
          <ul className="gerente-lista">
            {lugares.map((lugar) => (
              <li key={lugar.id} className="gerente-fila gerente-fila--lugar">
                <span className="gerente-fila__icono"><Icono nombre={lugar.tipo || 'pin'} /></span>
                <div className="gerente-fila__info">
                  <h3>{lugar.nombre}</h3>
                  <p>{lugar.direccion}{lugar.tipo ? ` · ${etiquetaTipo(lugar.tipo)}` : ''}</p>
                </div>
                <Insignia variante={lugar.verificado ? 'verificado' : undefined}>{lugar.verificado ? 'Verificado' : 'Pendiente'}</Insignia>
                <Boton variante="secundario" to={`/gerente/lugares/${lugar.id}`} aria-label={`Editar ${lugar.nombre}`}>Editar</Boton>
                {lugar.verificado && (
                  <Boton variante="secundario" onClick={() => handleLugarClick(lugar)} aria-label={`Ver estadísticas de ${lugar.nombre}`}>
                    Estadísticas
                  </Boton>
                )}
                <FilaVideoLugar
                  lugar={lugar}
                  onCambio={(actualizado) => setLugares((previos) => previos.map((l) => (l.id === actualizado.id ? { ...l, ...actualizado } : l)))}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Configuración */}
      <section {...seccion('config')} className="gerente-seccion">
        <SeccionCabecera titulo="Configuración" />
        <p className="gerente-vacio">
          Próximamente: edición del perfil del boliche, contacto y seguridad desde este panel.
        </p>
      </section>
    </div>
  );
}

export default VistaAdminBoliche;
