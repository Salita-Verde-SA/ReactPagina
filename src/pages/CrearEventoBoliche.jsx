import { useState, useContext, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import Campo from '../components/ui/Campo';
import CampoArchivo from '../components/ui/CampoArchivo';
import Switch from '../components/ui/Switch';
import Boton from '../components/ui/Boton';
import BotonCircular from '../components/ui/BotonCircular';
import EstadoVacio from '../components/ui/EstadoVacio';
import Icono from '../components/ui/Icono';
import Spinner from '../components/ui/Spinner';
import '../css/paginas/crearEvento.css';
import { obtenerEvento, crearEvento, actualizarEvento, subirPortada } from '../services/eventosService';
import { misLugares } from '../services/lugaresService';
import { formularioVacio, tipoEntradaVacio, publicacionDesdeForm, formDesdePublicacion, generosParaTipoLugar } from '../utils/formularioEvento';
import { urlPortada } from '../utils/imagenes';
import { TEXTOS } from '../utils/textos';

/** Fila con un interruptor: etiqueta, estado en texto y `Switch` (traduce al handleChange de checkbox). */
function FilaSwitch({ name, etiqueta, texto, marcado, onCambio, deshabilitado }) {
  return (
    <div className="evento-switch">
      <div>
        <strong>{etiqueta}</strong>
        <span>{texto}</span>
      </div>
      <Switch
        etiqueta={etiqueta}
        marcado={marcado}
        disabled={deshabilitado}
        onCambio={(valor) => onCambio({ target: { name, type: 'checkbox', checked: valor } })}
      />
    </div>
  );
}

function CrearEventoBoliche() {
  const { showModal } = useContext(ModalContext);
  const navigate = useNavigate();
  const { eventoId } = useParams();
  const modoEdicion = Boolean(eventoId);

  const [lugares, setLugares] = useState([]);
  const [cargandoLugares, setCargandoLugares] = useState(true);
  const [cargandoEvento, setCargandoEvento] = useState(modoEdicion);
  const [errorEvento, setErrorEvento] = useState(null);
  const [portadaActual, setPortadaActual] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [formData, setFormData] = useState(formularioVacio);

  // Efecto para calcular cupo total a partir de los cupos por categoría
  useEffect(() => {
    if (formData.cobraEntrada && formData.tiposEntrada.length > 0) {
      const cupoCalculado = formData.tiposEntrada.reduce((total, tipo) => {
        const cupoNumerico = parseInt(tipo.cupo, 10);
        return total + (isNaN(cupoNumerico) || cupoNumerico <= 0 ? 0 : cupoNumerico);
      }, 0);
      if (cupoCalculado > 0) {
          setFormData(prev => ({ ...prev, entradasTotales: cupoCalculado.toString() }));
      }
    }
  }, [formData.tiposEntrada, formData.cobraEntrada]);

  // Lugares del gerente (GET /lugares/mios)
  useEffect(() => {
    let activo = true;
    misLugares()
      .then((datos) => { if (activo) setLugares(Array.isArray(datos) ? datos : []); })
      .catch((error) => {
        if (activo) showModal(TEXTOS.errorTitulo, error.message || 'No se pudieron cargar tus lugares.', 'error');
      })
      .finally(() => { if (activo) setCargandoLugares(false); });
    return () => { activo = false; };
  }, [showModal]);

  // Modo edición: carga la publicación y precarga el formulario
  useEffect(() => {
    if (!modoEdicion) return undefined;
    let activo = true;
    setCargandoEvento(true);
    setErrorEvento(null);
    obtenerEvento(eventoId)
      .then((evento) => {
        if (!activo) return;
        setFormData(formDesdePublicacion(evento));
        setPortadaActual(urlPortada(evento));
      })
      .catch((error) => {
        if (activo) setErrorEvento(error.status === 404 ? (error.message || 'Evento no encontrado') : (error.message || 'No se pudo cargar el evento.'));
      })
      .finally(() => { if (activo) setCargandoEvento(false); });
    return () => { activo = false; };
  }, [eventoId, modoEdicion]);

  // Para publicar solo sirven los lugares verificados (en edición también se conserva el del evento)
  const lugaresDisponibles = useMemo(
    () => lugares.filter((l) => l.verificado || (modoEdicion && String(l.id) === String(formData.idLugarSeleccionado))),
    [lugares, modoEdicion, formData.idLugarSeleccionado]
  );
  const lugarActual = useMemo(
    () => lugares.find((l) => String(l.id) === String(formData.idLugarSeleccionado)) || null,
    [lugares, formData.idLugarSeleccionado]
  );
  const generosPermitidos = useMemo(() => {
    const lista = generosParaTipoLugar(lugarActual?.tipo);
    const actual = formData.tipoEvento;
    return actual && !lista.some((g) => g.id === actual) ? [...lista, { id: actual, label: actual }] : lista;
  }, [lugarActual, formData.tipoEvento]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
      // Resets específicos
      if (name === 'cobraEntrada' && !checked) {
        setFormData(prev => ({
          ...prev,
          tiposEntrada: [tipoEntradaVacio()],
          aceptaMercadoPago: false,
          generaQrUnico: false
        }));
      }
      if (name === 'verificacionEdad' && !checked) setFormData(prev => ({ ...prev, edadMinima: '' }));
      if (name === 'tieneColaboradores' && !checked) setFormData(prev => ({ ...prev, colaboradoresTexto: '' }));

    } else if (type === 'file') {
      const file = files[0];

      if (name === 'fotoEvento') {
        if (formData.fotoPreview) URL.revokeObjectURL(formData.fotoPreview);
        setFormData(prev => ({
          ...prev,
          fotoEvento: file,
          fotoPreview: file ? URL.createObjectURL(file) : null
        }));
      }

    } else if (type === 'number') {
      const numValue = value === '' ? '' : Math.max(0, parseInt(value, 10) || 0);
      setFormData(prev => ({ ...prev, [name]: numValue }));
    } else if (name === 'idLugarSeleccionado') {
      const sel = lugares.find(l => String(l.id) === String(value)) || null;
      const permitidos = generosParaTipoLugar(sel?.tipo).map(g => g.id);

      setFormData(prev => ({
        ...prev,
        idLugarSeleccionado: value,
        // si el género actual no está permitido para el tipo de lugar, resetear
        tipoEvento: prev.tipoEvento && permitidos.includes(prev.tipoEvento) ? prev.tipoEvento : ''
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleTipoEntradaChange = (index, field, value) => {
    const nuevosTipos = [...formData.tiposEntrada];
    let processedValue = value;
     if (field === 'precio' || field === 'cupo') {
       const numValue = parseFloat(value);
       processedValue = value === '' ? '' : (isNaN(numValue) || numValue < 0 ? nuevosTipos[index][field] : value);
        if (field === 'precio' && processedValue !== '') {
            const match = processedValue.match(/^\d*(\.\d{0,2})?$/);
            if (!match) processedValue = nuevosTipos[index][field];
        }
         if (field === 'cupo' && processedValue !== '') {
             if (!/^\d*$/.test(processedValue)) processedValue = nuevosTipos[index][field];
         }
     }
    nuevosTipos[index] = { ...nuevosTipos[index], [field]: processedValue };
    setFormData(prev => ({ ...prev, tiposEntrada: nuevosTipos }));
  };
  const addTipoEntrada = () => {
    setFormData(prev => ({
      ...prev,
      tiposEntrada: [...prev.tiposEntrada, tipoEntradaVacio()]
    }));
  };
  const removeTipoEntrada = (indexToRemove) => {
    if (formData.tiposEntrada.length <= 1) {
        showModal('Acción no permitida', 'Debe haber al menos un tipo de entrada si se cobra.', 'warning'); return;
    }
    setFormData(prev => ({
      ...prev,
      tiposEntrada: prev.tiposEntrada.filter((_, index) => index !== indexToRemove)
    }));
  };

  // Devuelve el mensaje de la primera validación que falla, o null
  const validar = () => {
    if (!formData.idLugarSeleccionado) {
      return [TEXTOS.errorTitulo, 'Tenés que seleccionar un lugar verificado para el evento.', 'error'];
    }
    if (!formData.tipoEvento || !generosPermitidos.some(g => g.id === formData.tipoEvento)) {
      return [TEXTOS.errorTitulo, 'Seleccioná un género permitido para el tipo de lugar seleccionado.', 'warning'];
    }

    if (formData.cobraEntrada) {
        const tiposInvalidos = formData.tiposEntrada.some(tipo => !tipo.nombre.trim() || tipo.precio === '' || parseFloat(tipo.precio) <= 0);
        if (tiposInvalidos) return ['Error en Entradas', 'Todas las categorías de entrada deben tener nombre y un precio válido > 0.', 'error'];
        const algunCupoDefinido = formData.tiposEntrada.some(tipo => tipo.cupo !== '' && parseInt(tipo.cupo, 10) > 0);
        const cupoGeneralDefinido = formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) > 0;
        if (!cupoGeneralDefinido && !algunCupoDefinido) return ['Cupo incompleto', 'Tenés que definir un cupo total o un cupo para al menos una categoría.', 'warning'];
    } else if (formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) <= 0 && formData.entradasTotales !== '0') {
         return ['Cupo incompleto', 'El cupo total debe ser > 0 o vacío (ilimitado).', 'warning'];
    }

    if (formData.verificacionEdad && (!formData.edadMinima || parseInt(formData.edadMinima, 10) <= 0)) return [TEXTOS.errorTitulo, 'Ingresá una edad mínima válida > 0.', 'error'];
    // La portada es obligatoria solo al crear; al editar se conserva la actual
    if (!modoEdicion && !formData.fotoEvento) return [TEXTOS.errorTitulo, 'Tenés que seleccionar una foto para el evento.', 'warning'];

    const capacidadNum = parseInt(formData.capacidadMaximaHabilitada, 10);
    if (!capacidadNum || capacidadNum <= 0) {
        return ['Datos incompletos', 'Tenés que ingresar una Capacidad Máxima Habilitada válida y mayor a 0.', 'error'];
    }
    if (!formData.contactoPublico.trim()) {
        return ['Datos incompletos', 'Tenés que ingresar un Contacto Público para consultas del evento.', 'error'];
    }

    // Cupo de venta vs capacidad máxima
    let cupoReal = 0;
    if (formData.cobraEntrada) {
        const cupoCalculado = formData.tiposEntrada.reduce((total, tipo) => total + (parseInt(tipo.cupo, 10) || 0), 0);
        cupoReal = (cupoCalculado > 0) ? cupoCalculado : (parseInt(formData.entradasTotales, 10) || 0);
    } else {
         cupoReal = parseInt(formData.entradasTotales, 10) || 0;
    }
    if (cupoReal > 0 && cupoReal > capacidadNum) {
        return ['Error de Cupo', `El cupo total a la venta (${cupoReal}) no puede superar la capacidad máxima habilitada del lugar (${capacidadNum}).`, 'error'];
    }
    return null;
  };

  // Submit del formulario: crea o actualiza y, si se eligió una portada, la sube
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (guardando) return;

    const problema = validar();
    if (problema) { showModal(...problema); return; }

    setGuardando(true);
    try {
        const cuerpo = publicacionDesdeForm(formData, { tipoLugar: lugarActual?.tipo });
        const guardado = modoEdicion
          ? await actualizarEvento(eventoId, cuerpo)
          : await crearEvento(cuerpo);
        const idEvento = guardado?.id || eventoId;

        let portadaFallo = false;
        if (formData.fotoEvento && idEvento) {
          try {
            await subirPortada(idEvento, formData.fotoEvento);
          } catch {
            portadaFallo = true;
          }
        }

        const irAlPanel = () => navigate('/vista-admin-boliche');
        if (portadaFallo) {
          showModal(
            modoEdicion ? 'Evento actualizado' : 'Evento creado',
            `El evento "${formData.titulo}" se guardó, pero no se pudo subir la portada. Podés cargarla de nuevo desde "Editar".`,
            'warning',
            irAlPanel
          );
        } else if (modoEdicion) {
          showModal('Evento actualizado', `Los cambios de "${formData.titulo}" se guardaron.`, 'success', irAlPanel);
        } else {
          showModal('Evento creado', `El evento "${formData.titulo}" ha sido creado.`, 'success', irAlPanel);
        }
    } catch (error) {
        showModal(TEXTOS.errorTitulo, error.message || (modoEdicion ? 'No se pudo guardar el evento.' : 'No se pudo crear el evento.'), 'error');
    } finally {
        setGuardando(false);
    }
  };

  if (modoEdicion && cargandoEvento) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <Spinner etiqueta="Cargando evento…" mostrarEtiqueta />
      </div>
    );
  }

  if (modoEdicion && errorEvento) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <CabeceraPagina titulo="Editar evento" />
        <div role="alert">
          <EstadoVacio
            icono="alerta"
            texto={errorEvento}
            accion={{ texto: 'Volver al panel', to: '/vista-admin-boliche', variante: 'secundario' }}
          />
        </div>
      </div>
    );
  }

  const cupoPorCategoria = formData.tiposEntrada.some((t) => t.cupo !== '' && parseInt(t.cupo, 10) > 0);

  return (
    <div className="ui-pagina ui-pagina--estrecha crear-evento">
      <CabeceraPagina
        titulo={modoEdicion ? 'Editar evento' : 'Crear evento'}
        volverA="/vista-admin-boliche"
        volverTexto="Volver al panel"
      />

      <form className="evento-form" onSubmit={handleSubmit}>
        <section className="evento-seccion" aria-labelledby="evento-basico">
          <SeccionCabecera id="evento-basico" titulo="Información básica" />
          <Campo etiqueta="Título del evento *" id="titulo" name="titulo" value={formData.titulo} onChange={handleChange} required />
          <Campo etiqueta="Descripción *" id="descripcion" name="descripcion" as="textarea" rows="5" value={formData.descripcion} onChange={handleChange} required />
          <Campo etiqueta="Lugar del evento *" id="idLugarSeleccionado" name="idLugarSeleccionado" as="select" value={formData.idLugarSeleccionado} onChange={handleChange} required>
            <option value="">Seleccioná un lugar verificado...</option>
            {lugaresDisponibles.map((lugar) => (
              <option key={lugar.id} value={lugar.id}>
                {lugar.nombre} ({lugar.direccion})
              </option>
            ))}
          </Campo>
          {!cargandoLugares && lugaresDisponibles.length === 0 && (
            <p className="evento-ayuda" role="alert">
              No tenés ningún lugar verificado todavía. Agregá tu lugar desde el panel y esperá su verificación para poder publicar eventos.
            </p>
          )}
          <p className="evento-ayuda">Si no ves tu lugar, andá a «Lugares» en el panel para agregarlo y verificarlo.</p>
          <Campo etiqueta="Fecha y hora *" id="fechaEvento" name="fechaEvento" type="datetime-local" value={formData.fechaEvento} onChange={handleChange} required />
        </section>

        <section className="evento-seccion" aria-labelledby="evento-genero">
          <SeccionCabecera id="evento-genero" titulo="Género" />
          <Campo
            etiqueta="Género del evento *"
            id="tipoEvento"
            name="tipoEvento"
            as="select"
            value={formData.tipoEvento}
            onChange={handleChange}
            required
            disabled={!formData.idLugarSeleccionado}
          >
            <option value="">{formData.idLugarSeleccionado ? 'Seleccioná un género...' : 'Seleccioná primero un lugar...'}</option>
            {(formData.idLugarSeleccionado ? generosPermitidos : []).map((g) => (
              <option key={g.id} value={g.id}>{g.label}</option>
            ))}
          </Campo>
          {lugarActual?.tipo && <p className="evento-ayuda">Géneros permitidos para: {lugarActual.tipo}</p>}
        </section>

        <section className="evento-seccion" aria-labelledby="evento-entradas">
          <SeccionCabecera id="evento-entradas" titulo="Entradas y acceso" />
          <FilaSwitch
            name="cobraEntrada"
            etiqueta="¿Cobrar entrada?"
            texto={formData.cobraEntrada ? 'Sí' : 'No (gratis)'}
            marcado={formData.cobraEntrada}
            onCambio={handleChange}
          />

          {formData.cobraEntrada && (
            <>
              <div className="evento-tipos">
                <p className="ui-campo-etiqueta">Categorías de entrada *</p>
                {formData.tiposEntrada.map((tipo, index) => (
                  <div key={tipo.id} className="evento-tipo">
                    <Campo etiqueta="Nombre" placeholder="Ej: VIP" value={tipo.nombre} onChange={(e) => handleTipoEntradaChange(index, 'nombre', e.target.value)} required />
                    <Campo etiqueta="Precio (ARS)" type="number" value={tipo.precio} onChange={(e) => handleTipoEntradaChange(index, 'precio', e.target.value)} min="0.01" step="0.01" required />
                    <Campo etiqueta="Cupo (opcional)" type="number" value={tipo.cupo} onChange={(e) => handleTipoEntradaChange(index, 'cupo', e.target.value)} min="0" step="1" />
                    <BotonCircular
                      etiqueta={`Eliminar categoría ${index + 1}`}
                      icono="papelera"
                      tamanio="sm"
                      onClick={() => removeTipoEntrada(index)}
                      disabled={formData.tiposEntrada.length <= 1}
                    />
                  </div>
                ))}
                <Boton variante="secundario" onClick={addTipoEntrada}>
                  <Icono nombre="mas" /> Añadir categoría
                </Boton>
              </div>
              <Campo
                etiqueta="Cupo total general"
                id="entradasTotales"
                name="entradasTotales"
                type="number"
                min="0"
                placeholder="Calculado o manual"
                value={formData.entradasTotales}
                onChange={handleChange}
                readOnly={cupoPorCategoria}
              />
              <FilaSwitch
                name="aceptaMercadoPago"
                etiqueta="Aceptar Mercado Pago"
                texto={formData.aceptaMercadoPago ? 'Activado' : 'Desactivado'}
                marcado={formData.aceptaMercadoPago}
                onCambio={handleChange}
              />
              <FilaSwitch
                name="generaQrUnico"
                etiqueta="Generar QR único por entrada"
                texto={formData.generaQrUnico ? 'Activado' : 'Desactivado'}
                marcado={formData.generaQrUnico}
                onCambio={handleChange}
                deshabilitado={!formData.cobraEntrada}
              />
              <p className="evento-ayuda">Si lo activás, cada entrada vendida tiene un código QR diferente para validación.</p>
            </>
          )}

          {!formData.cobraEntrada && (
            <>
              <Campo
                etiqueta="Cupo total (opcional, 0 = ilimitado)"
                id="entradasTotales"
                name="entradasTotales"
                type="number"
                min="0"
                placeholder="Ej: 500"
                value={formData.entradasTotales}
                onChange={handleChange}
              />
              <p className="evento-ayuda">Dejalo en 0 o vacío para «ilimitado» (por orden de llegada).</p>
            </>
          )}

          <FilaSwitch
            name="verificacionEdad"
            etiqueta="¿Verificar edad?"
            texto={formData.verificacionEdad ? 'Sí' : 'No'}
            marcado={formData.verificacionEdad}
            onCambio={handleChange}
          />
          {formData.verificacionEdad && (
            <Campo etiqueta="Edad mínima *" id="edadMinima" name="edadMinima" type="number" min="1" placeholder="Ej: 18" value={formData.edadMinima} onChange={handleChange} required />
          )}
        </section>

        <section className="evento-seccion" aria-labelledby="evento-multimedia">
          <SeccionCabecera id="evento-multimedia" titulo="Imagen y contacto" />
          <CampoArchivo
            etiqueta={`Foto del evento (póster)${modoEdicion ? '' : ' *'}`}
            icono="imagen"
            textoAccion="Seleccionar imagen"
            nombreArchivo={formData.fotoEvento ? formData.fotoEvento.name : undefined}
            id="fotoEventoInput"
            name="fotoEvento"
            accept="image/*"
            onChange={handleChange}
            required={!modoEdicion}
          />
          {(formData.fotoPreview || portadaActual) && (
            <div className="evento-vista">
              <img src={formData.fotoPreview || portadaActual} alt="Vista previa de la portada del evento" />
            </div>
          )}
          <Campo
            etiqueta="Contacto público (consultas) *"
            id="contactoPublico"
            name="contactoPublico"
            placeholder="Email o WhatsApp para asistentes"
            value={formData.contactoPublico}
            onChange={handleChange}
            required
          />
          <FilaSwitch
            name="esAccesible"
            etiqueta="¿Lugar accesible?"
            texto={formData.esAccesible ? 'Sí, es accesible' : 'No / no informado'}
            marcado={formData.esAccesible}
            onCambio={handleChange}
          />
          <FilaSwitch
            name="tieneColaboradores"
            etiqueta="¿Colaboradores?"
            texto={formData.tieneColaboradores ? 'Sí' : 'No'}
            marcado={formData.tieneColaboradores}
            onCambio={handleChange}
          />
          {formData.tieneColaboradores && (
            <Campo
              etiqueta="Nombres de los colaboradores"
              id="colaboradoresTexto"
              name="colaboradoresTexto"
              placeholder="Ej: DJ invitado, marca sponsor"
              value={formData.colaboradoresTexto}
              onChange={handleChange}
            />
          )}
        </section>

        <section className="evento-seccion" aria-labelledby="evento-lugar">
          <SeccionCabecera id="evento-lugar" titulo="Datos del lugar" />
          <Campo
            etiqueta="Capacidad máxima habilitada *"
            id="capacidadMaximaHabilitada"
            name="capacidadMaximaHabilitada"
            type="number"
            min="1"
            placeholder="Capacidad legal del lugar"
            value={formData.capacidadMaximaHabilitada}
            onChange={handleChange}
            required
          />
          <p className="evento-ayuda">El cupo total de entradas no puede superar este número.</p>
          <Campo
            etiqueta="Link de Google Maps (opcional)"
            id="linkUbicacion"
            name="linkUbicacion"
            placeholder="https://maps.app.goo.gl/..."
            value={formData.linkUbicacion}
            onChange={handleChange}
          />
        </section>

        <div className="evento-acciones">
          <Boton variante="primario" type="submit" disabled={guardando} aria-busy={guardando || undefined}>
            {guardando ? <Spinner decorativo tamanio="sm" /> : <Icono nombre="guardar" />} {modoEdicion ? 'Guardar cambios' : 'Crear evento'}
          </Boton>
          <Boton variante="secundario" to="/vista-admin-boliche">
            Cancelar
          </Boton>
        </div>
      </form>
    </div>
  );
}

export default CrearEventoBoliche;
