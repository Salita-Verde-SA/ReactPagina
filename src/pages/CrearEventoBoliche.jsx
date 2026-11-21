import React, { useState, useContext, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import '../css/AdminDeveloper/CrearEventoBoliche.css';
import { obtenerEvento, crearEvento, actualizarEvento, subirPortada } from '../services/eventosService';
import { misLugares } from '../services/lugaresService';
import { formularioVacio, tipoEntradaVacio, publicacionDesdeForm, formDesdePublicacion, generosParaTipoLugar } from '../utils/formularioEvento';
import { urlPortada } from '../utils/imagenes';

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
        if (activo) showModal('Error', error.message || 'No se pudieron cargar tus lugares.', 'error');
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
      return ['Error', 'Debes seleccionar un lugar verificado para el evento.', 'error'];
    }
    if (!formData.tipoEvento || !generosPermitidos.some(g => g.id === formData.tipoEvento)) {
      return ['Error', 'Selecciona un género permitido para el tipo de lugar seleccionado.', 'warning'];
    }

    if (formData.cobraEntrada) {
        const tiposInvalidos = formData.tiposEntrada.some(tipo => !tipo.nombre.trim() || tipo.precio === '' || parseFloat(tipo.precio) <= 0);
        if (tiposInvalidos) return ['Error en Entradas', 'Todas las categorías de entrada deben tener nombre y un precio válido > 0.', 'error'];
        const algunCupoDefinido = formData.tiposEntrada.some(tipo => tipo.cupo !== '' && parseInt(tipo.cupo, 10) > 0);
        const cupoGeneralDefinido = formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) > 0;
        if (!cupoGeneralDefinido && !algunCupoDefinido) return ['Error en Cupo', 'Debes definir un cupo total o un cupo para al menos una categoría.', 'warning'];
    } else if (formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) <= 0 && formData.entradasTotales !== '0') {
         return ['Error en Cupo', 'El cupo total debe ser > 0 o vacío (ilimitado).', 'warning'];
    }

    if (formData.verificacionEdad && (!formData.edadMinima || parseInt(formData.edadMinima, 10) <= 0)) return ['Error', 'Ingresa una edad mínima válida > 0.', 'error'];
    // La portada es obligatoria solo al crear; al editar se conserva la actual
    if (!modoEdicion && !formData.fotoEvento) return ['Error', 'Debes seleccionar una foto para el evento.', 'warning'];

    const capacidadNum = parseInt(formData.capacidadMaximaHabilitada, 10);
    if (!capacidadNum || capacidadNum <= 0) {
        return ['Error en Datos', 'Debes ingresar una Capacidad Máxima Habilitada válida y mayor a 0.', 'error'];
    }
    if (!formData.contactoPublico.trim()) {
        return ['Error en Datos', 'Debes ingresar un Contacto Público para consultas del evento.', 'error'];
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
        showModal('Error', error.message || (modoEdicion ? 'No se pudo guardar el evento.' : 'No se pudo crear el evento.'), 'error');
    } finally {
        setGuardando(false);
    }
  };

  if (modoEdicion && cargandoEvento) {
    return (
      <div className="crear-evento-page-container">
        <p role="status">Cargando evento…</p>
      </div>
    );
  }

  if (modoEdicion && errorEvento) {
    return (
      <div className="crear-evento-page-container">
        <div className="admin-panel__header">
          <h1><i className="fas fa-exclamation-circle"></i> Editar evento</h1>
        </div>
        <p role="alert">{errorEvento}</p>
        <Link to="/vista-admin-boliche" className="admin-panel__btn admin-panel__btn--secondary">
          <i className="fas fa-arrow-left"></i> Volver al panel
        </Link>
      </div>
    );
  }

  return (
    <div className="crear-evento-page-container">
      <div className="admin-panel__header">
        <h1>
          <i className={modoEdicion ? 'fas fa-edit' : 'fas fa-plus-circle'}></i>{' '}
          {modoEdicion ? 'Editar evento' : 'Crear Nuevo Evento'}
        </h1>
        <Link to="/vista-admin-boliche" className="admin-panel__btn admin-panel__btn--secondary">
          <i className="fas fa-arrow-left"></i> Cancelar
        </Link>
      </div>

      <form className="crear-evento-form" onSubmit={handleSubmit}>
        <div className="form-grid-layout">
          {/* Columna Izquierda */}
          <div className="form-column">
            
            {/* Tarjeta: Información Básica (MODIFICADA) */}
            <div className="form-card">
              <h2><i className="fas fa-info-circle"></i> Información Básica</h2>
                <div className="admin-panel__form-group">
                <label htmlFor="titulo">Título del Evento *</label>
                <input type="text" id="titulo" name="titulo" value={formData.titulo} onChange={handleChange} required />
              </div>
              <div className="admin-panel__form-group">
                <label htmlFor="descripcion">Descripción *</label>
                <textarea id="descripcion" name="descripcion" value={formData.descripcion} onChange={handleChange} rows="5" required></textarea>
              </div>

              {/* --- CAMPO DE LUGAR AÑADIDO --- */}
              <div className="admin-panel__form-group">
                <label htmlFor="idLugarSeleccionado">Lugar del Evento *</label>
                <select id="idLugarSeleccionado" name="idLugarSeleccionado" value={formData.idLugarSeleccionado} onChange={handleChange} required>
                    <option value="">Selecciona un lugar verificado...</option>
                    {lugaresDisponibles.map(lugar => (
                        <option key={lugar.id} value={lugar.id}>
                            {lugar.nombre} ({lugar.direccion})
                        </option>
                    ))}
                </select>
                {!cargandoLugares && lugaresDisponibles.length === 0 && (
                  <p className="form-hint" role="alert">
                    No tenés ningún lugar verificado todavía. Agregá tu lugar desde el panel y esperá su verificación para poder publicar eventos.
                  </p>
                )}
                <p className="form-hint">
                    Si no ves tu lugar, ve a "Gestionar Lugares" para agregarlo y verificarlo.
                </p>
              </div>
              {/* --- FIN CAMPO DE LUGAR --- */}

              <div className="admin-panel__form-group">
                <label htmlFor="fechaEvento">Fecha y Hora *</label>
                <input type="datetime-local" id="fechaEvento" name="fechaEvento" value={formData.fechaEvento} onChange={handleChange} required />
              </div>
            </div>

            {/* Tarjeta: Género (REEMPLAZA "Categoría") */}
            <div className="form-card">
              <h2><i className="fas fa-music"></i> Género</h2>
              <div className="admin-panel__form-group">
                <label htmlFor="tipoEvento">Género del Evento *</label>
                <select
                  id="tipoEvento"
                  name="tipoEvento"
                  value={formData.tipoEvento}
                  onChange={handleChange}
                  required
                  disabled={!formData.idLugarSeleccionado}
                  title={!formData.idLugarSeleccionado ? 'Seleccione primero un lugar verificado' : ''}
                >
                  <option value="">
                    {formData.idLugarSeleccionado ? 'Selecciona un género...' : 'Selecciona primero un lugar...'}
                  </option>
                  {(formData.idLugarSeleccionado ? generosPermitidos : []).map(g => (
                    <option key={g.id} value={g.id}>{g.label}</option>
                  ))}
                </select>
                {lugarActual?.tipo && (
                  <p className="form-hint">Géneros permitidos para: {lugarActual.tipo}</p>
                )}
              </div>
            </div>

             {/* Tarjeta: Multimedia y Extras (sin cambios) */}
            <div className="form-card">
              <h2><i className="fas fa-image"></i> Multimedia y Extras</h2>
                <div className="admin-panel__form-group">
                <label htmlFor="fotoEventoInput">Foto del Evento (Poster){modoEdicion ? '' : ' *'}</label>
                <label htmlFor="fotoEventoInput" className="file-upload-button">
                    <i className="fas fa-upload"></i> {formData.fotoEvento ? formData.fotoEvento.name : '   Seleccionar Imagen'}
                </label>
                <input type="file" id="fotoEventoInput" name="fotoEvento" accept="image/*" onChange={handleChange} required={!modoEdicion} style={{ display: 'none' }}/>
                {(formData.fotoPreview || portadaActual) && (
                  <div className="image-preview-container">
                    <img src={formData.fotoPreview || portadaActual} alt="Vista previa" className="image-preview" />
                  </div>
                )}
              </div>
              <div className="admin-panel__form-group">
                <label htmlFor="contactoPublico">Contacto Público (Consultas) *</label>
                <input 
                    type="text" id="contactoPublico" name="contactoPublico" 
                    value={formData.contactoPublico} onChange={handleChange} 
                    placeholder="Email o N° de WhatsApp para asistentes" required 
                />
              </div>
              <div className="admin-panel__form-group inline-group">
                <label htmlFor="esAccesible">¿Lugar accesible?</label>
                <label className="switch">
                    <input type="checkbox" id="esAccesible" name="esAccesible" checked={formData.esAccesible} onChange={handleChange} />
                    <span className="slider round"></span>
                </label>
                <span>{formData.esAccesible ? 'Sí, es accesible' : 'No / No informado'}</span>
              </div>
                <hr className="card-divider"/>
              <div className="admin-panel__form-group inline-group">
                <label htmlFor="tieneColaboradores">¿Colaboradores?</label>
                <label className="switch">
                  <input type="checkbox" id="tieneColaboradores" name="tieneColaboradores" checked={formData.tieneColaboradores} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
                <span>{formData.tieneColaboradores ? 'Sí' : 'No'}</span>
              </div>
              {formData.tieneColaboradores && (
                <div className="admin-panel__form-group">
                  <label htmlFor="colaboradoresTexto">Nombres:</label>
                  <input type="text" id="colaboradoresTexto" name="colaboradoresTexto" value={formData.colaboradoresTexto} onChange={handleChange} placeholder="Ej: DJ Invitado, Marca Sponsor" />
                </div>
              )}
            </div>
          </div> {/* Fin Columna Izquierda */}

          {/* Columna Derecha */}
          <div className="form-column">
            {/* Tarjeta: Entradas y Acceso (MODIFICADA) */}
            <div className="form-card">
              <h2><i className="fas fa-ticket-alt"></i> Entradas y Acceso</h2>
              {/* Checkbox "Cobrar Entrada" (sin cambios) */}
              <div className="admin-panel__form-group inline-group">
                <label htmlFor="cobraEntrada">¿Cobrar Entrada?</label>
                <label className="switch">
                  <input type="checkbox" id="cobraEntrada" name="cobraEntrada" checked={formData.cobraEntrada} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
                <span>{formData.cobraEntrada ? 'Sí' : 'No (Gratis)'}</span>
              </div>

              {/* Lógica de Entradas Pagas (sin cambios) */}
               {formData.cobraEntrada && (
                 <div className="tipos-entrada-section">
                   <label className="tipos-entrada-label">Categorías de Entrada *</label>
                   {formData.tiposEntrada.map((tipo, index) => (
                     <div key={tipo.id} className="tipo-entrada-item">
                       <input type="text" placeholder="Nombre (Ej: VIP)" value={tipo.nombre} onChange={(e) => handleTipoEntradaChange(index, 'nombre', e.target.value)} required />
                       <input type="number" placeholder="Precio (ARS)" value={tipo.precio} onChange={(e) => handleTipoEntradaChange(index, 'precio', e.target.value)} min="0.01" step="0.01" required />
                       <input type="number" placeholder="Cupo (Opc.)" value={tipo.cupo} onChange={(e) => handleTipoEntradaChange(index, 'cupo', e.target.value)} min="0" step="1" /> 
                       <button type="button" className="remove-tipo-btn" onClick={() => removeTipoEntrada(index)} disabled={formData.tiposEntrada.length <= 1} title="Eliminar categoría"> <i className="fas fa-trash-alt"></i> </button>
                     </div>
                   ))}
                   <button type="button" className="add-tipo-btn" onClick={addTipoEntrada}> <i className="fas fa-plus"></i> Añadir Categoría </button>
                   <hr className="card-divider"/>
                   <div className="admin-panel__form-group">
                       <label htmlFor="entradasTotales"> Cupo Total General </label>
                       <input type="number" id="entradasTotales" name="entradasTotales" value={formData.entradasTotales} onChange={handleChange} min="0" placeholder="Calculado o Manual"
                           readOnly={formData.tiposEntrada.some(t => t.cupo !== '' && parseInt(t.cupo, 10) > 0)}
                           title={formData.tiposEntrada.some(t => t.cupo !== '' && parseInt(t.cupo, 10) > 0) ? "Calculado de categorías" : "Ingrese cupo total"} />
                   </div>
                   <div className="admin-panel__form-group inline-group">
                       <label htmlFor="aceptaMercadoPago">Aceptar Mercado Pago:</label>
                       <label className="switch"> <input type="checkbox" id="aceptaMercadoPago" name="aceptaMercadoPago" checked={formData.aceptaMercadoPago} onChange={handleChange} /> <span className="slider round"></span> </label>
                       <span>{formData.aceptaMercadoPago ? 'Activado' : 'Desactivado'}</span>
                   </div>
                   <hr className="card-divider"/>
                   <div className="admin-panel__form-group inline-group">
                       <label htmlFor="generaQrUnico">Generar QR único por entrada:</label>
                       <label className="switch">
                           <input type="checkbox" id="generaQrUnico" name="generaQrUnico" checked={formData.generaQrUnico} onChange={handleChange} disabled={!formData.cobraEntrada} />
                           <span className="slider round"></span>
                       </label>
                       <span>{formData.generaQrUnico ? 'Activado' : 'Desactivado'}</span>
                   </div>
                    <p className="form-hint" style={{ marginTop: '-10px', marginBottom: '15px' }}>
                        Si activas esto, cada entrada vendida tendrá un código QR diferente para validación.
                    </p>
                 </div>
               )}

              {/* Lógica de Entradas Gratis (sin cambios) */}
               {!formData.cobraEntrada && (
                   <div className="admin-panel__form-group">
                       <label htmlFor="entradasTotales">Cupo Total (Opcional, 0 = ilimitado)</label>
                       <input type="number" id="entradasTotales" name="entradasTotales" value={formData.entradasTotales} onChange={handleChange} min="0" placeholder="Ej: 500" />
                        <p className="form-hint">Dejar en 0 o vacío para "ilimitado" (por orden de llegada).</p>
                   </div>
               )}

              <hr className="card-divider"/>
              {/* Verificación de Edad (sin cambios) */}
              <div className="admin-panel__form-group inline-group">
                <label htmlFor="verificacionEdad">¿Verificar Edad?</label>
                <label className="switch"> <input type="checkbox" id="verificacionEdad" name="verificacionEdad" checked={formData.verificacionEdad} onChange={handleChange} /> <span className="slider round"></span> </label>
                <span>{formData.verificacionEdad ? 'Sí' : 'No'}</span>
              </div>
              {formData.verificacionEdad && (
                <div className="admin-panel__form-group">
                  <label htmlFor="edadMinima">Edad Mínima *</label>
                  <input type="number" id="edadMinima" name="edadMinima" value={formData.edadMinima} onChange={handleChange} min="1" placeholder="Ej: 18" required={formData.verificacionEdad} />
                </div>
              )}
            </div> 

            {/* --- TARJETA DE VERIFICACIÓN ELIMINADA --- */}
            {/* Ya no es necesario, se valida al crear el lugar */}

             {/* Tarjeta: Datos del Lugar (MODIFICADA) */}
             <div className="form-card">
                 <h2><i className="fas fa-shield-alt"></i> Datos del Lugar</h2>
                 <div className="admin-panel__form-group">
                   <label htmlFor="capacidadMaximaHabilitada">Capacidad Máxima Habilitada *</label>
                   <input 
                       type="number" id="capacidadMaximaHabilitada" name="capacidadMaximaHabilitada" 
                       value={formData.capacidadMaximaHabilitada} onChange={handleChange} 
                       placeholder="Capacidad legal del lugar" min="1" required 
                   />
                    <p className="form-hint">
                        El cupo total de entradas no podrá superar este número.
                    </p>
                 </div>
                 <div className="admin-panel__form-group">
                   <label htmlFor="linkUbicacion">Link Google Maps (Opcional)</label>
                   <input 
                       type="text" id="linkUbicacion" name="linkUbicacion" 
                       value={formData.linkUbicacion} onChange={handleChange} 
                       placeholder="https://maps.app.goo.gl/..." 
                   />
                 </div>
             </div>
          </div> {/* Fin Columna Derecha */}
        </div> {/* Fin del form-grid-layout */}

        {/* --- Acciones (sin cambios) --- */}
        <div className="admin-panel__form-actions">
           <button type="submit" className="admin-panel__btn admin-panel__btn--primary" disabled={guardando}> <i className="fas fa-save"></i> {modoEdicion ? 'Guardar cambios' : 'Crear Evento'} </button>
           <Link to="/vista-admin-boliche" className="admin-panel__btn admin-panel__btn--secondary"> <i className="fas fa-times"></i> Cancelar </Link>
        </div>
      </form>
    </div>
  );
}

export default CrearEventoBoliche;