import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ModalContext } from '../App';
import '../css/AdminDeveloper/CrearEventoBoliche.css';

// --- NUEVO: Lista de géneros de portada (pantalla de inicio) ---
const GENEROS_TODOS = [
  'Techno', 'Electronica', 'Trap', 'Reggaeton', 'Cachengue',
  'Rock', 'Pop', 'Rap & Freestyle', 'Jazz', 'Folklore'
];

// --- NUEVO: Mapa de géneros permitidos por tipo de lugar ---
const GENEROS_POR_TIPO_LUGAR = {
  Boliche: ['Techno', 'Electronica', 'Trap', 'Reggaeton', 'Cachengue'],
  Bar: ['Rock', 'Jazz', 'Pop', 'Folklore', 'Rap & Freestyle', 'Reggaeton', 'Trap'],
  'Centro Cultural': ['Rock', 'Pop', 'Jazz', 'Folklore', 'Rap & Freestyle'],
  Estadio: ['Rock', 'Pop', 'Rap & Freestyle', 'Electronica'],
  Teatro: ['Jazz', 'Folklore', 'Pop'],
  Restaurante: ['Jazz', 'Folklore', 'Pop'],
  Feria: ['Folklore', 'Pop'],
  Museo: ['Jazz', 'Folklore'],
  Bodega: ['Jazz', 'Folklore', 'Pop'],
  Otro: GENEROS_TODOS
};


function CrearEventoBoliche() {
  const { showModal } = useContext(ModalContext);
  const navigate = useNavigate();

  // --- NUEVO: auth y lugar actual ---
  const [authUser, setAuthUser] = useState(null);
  const [lugaresVerificados, setLugaresVerificados] = useState([]);
  const [lugarActual, setLugarActual] = useState(null);

  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    fechaEvento: '',
    idLugarSeleccionado: '',
    visible: true,
    entradasTotales: '',
    cobraEntrada: false,
    tiposEntrada: [{ id: Date.now(), nombre: '', precio: '', cupo: '' }],
    generaQrUnico: false,
    verificacionEdad: false,
    edadMinima: '',
    fotoEvento: null,
    fotoPreview: null,
    aceptaMercadoPago: false,
    tieneColaboradores: false,
    colaboradoresTexto: '',
    tipoEvento: '', // REUTILIZADO como "género"
    // ELIMINADO: subtipoEvento
    capacidadMaximaHabilitada: '', 
    linkUbicacion: '', 
    contactoPublico: '', 
    esAccesible: false,
  });

  // Efecto para calcular cupo total (sin cambios)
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

  // --- NUEVO: Cargar usuario y lugares verificados del admin ---
  useEffect(() => {
    const cargarAuthYLugares = async () => {
      try {
        const meRes = await fetch('http://localhost:8090/api/auth/me', { credentials: 'include' });
        if (!meRes.ok) throw new Error('No autenticado');
        const me = await meRes.json();
        const isAdmin = Array.isArray(me.roles) ? me.roles.includes('ADMIN') : (me.rol === 'ADMIN');
        if (!isAdmin) {
          showModal('Acceso restringido', 'Solo administradores pueden crear eventos.', 'error');
          navigate('/vista-admin-boliche');
          return;
        }
        setAuthUser(me);

        const adminId = me.id;
        const lugaresRes = await fetch(`http://localhost:8090/api/lugares/administrador/${adminId}`, { credentials: 'include' });
        if (lugaresRes.ok) {
          const lugares = await lugaresRes.json();
          setLugaresVerificados((lugares || []).filter(l => l.verificado));
        }
      } catch (err) {
        console.error(err);
        showModal('Error', 'No se pudo validar la sesión.', 'error');
        navigate('/vista-admin-boliche');
      }
    };
    cargarAuthYLugares();
  }, [navigate, showModal]);

  // handleChange (MODIFICADO)
  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: checked }));
      // Resets específicos
      if (name === 'cobraEntrada' && !checked) {
        setFormData(prev => ({
          ...prev,
          tiposEntrada: [{ id: Date.now(), nombre: '', precio: '', cupo: '' }],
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
      // --- LÓGICA DE 'comprobanteLugar' ELIMINADA ---

    } else if (type === 'number') {
      const numValue = value === '' ? '' : Math.max(0, parseInt(value, 10) || 0);
      setFormData(prev => ({ ...prev, [name]: numValue }));
    } else if (name === 'idLugarSeleccionado') {
      const sel = lugaresVerificados.find(l => String(l.id) === String(value)) || null;
      const tipoLugar = sel?.tipo || 'Otro';
      const permitidos = GENEROS_POR_TIPO_LUGAR[tipoLugar] || GENEROS_TODOS;

      setLugarActual(sel);
      setFormData(prev => ({
        ...prev,
        idLugarSeleccionado: value,
        // si el género actual no está permitido para el tipo de lugar, resetear
        tipoEvento: prev.tipoEvento && permitidos.includes(prev.tipoEvento) ? prev.tipoEvento : ''
      }));
    } else if (name === 'tipoEvento') {
      setFormData(prev => ({ ...prev, tipoEvento: value }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // ... (handleTipoEntradaChange, addTipoEntrada, removeTipoEntrada sin cambios) ...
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
      tiposEntrada: [...prev.tiposEntrada, { id: Date.now(), nombre: '', precio: '', cupo: '' }]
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
  // ---

  // Submit del formulario
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.idLugarSeleccionado) {
      showModal('Error', 'Debes seleccionar un lugar verificado para el evento.', 'error'); return;
    }

    // Validación de género según tipo de lugar
    const tipoLugar = lugarActual?.tipo || 'Otro';
    const permitidos = GENEROS_POR_TIPO_LUGAR[tipoLugar] || GENEROS_TODOS;
    if (!formData.tipoEvento || !permitidos.includes(formData.tipoEvento)) {
      showModal('Error', 'Selecciona un género permitido para el tipo de lugar seleccionado.', 'warning'); return;
    }

    // Validaciones de Cupo (existentes)
    if (formData.cobraEntrada) {
        const tiposInvalidos = formData.tiposEntrada.some(tipo => !tipo.nombre.trim() || tipo.precio === '' || parseFloat(tipo.precio) <= 0);
        if (tiposInvalidos) { showModal('Error en Entradas', 'Todas las categorías de entrada deben tener nombre y un precio válido > 0.', 'error'); return; }
        const algunCupoDefinido = formData.tiposEntrada.some(tipo => tipo.cupo !== '' && parseInt(tipo.cupo, 10) > 0);
        const cupoGeneralDefinido = formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) > 0;
        const cupoCalculado = formData.tiposEntrada.reduce((total, tipo) => total + (parseInt(tipo.cupo, 10) || 0), 0);
        if (!cupoGeneralDefinido && !algunCupoDefinido) { showModal('Error en Cupo', 'Debes definir un cupo total o un cupo para al menos una categoría.', 'warning'); return; }
        if (algunCupoDefinido && cupoGeneralDefinido && cupoCalculado !== parseInt(formData.entradasTotales, 10)) {
             showModal('Advertencia de Cupo', `La suma de cupos por categoría (${cupoCalculado}) difiere del cupo total (${formData.entradasTotales}). Se usará la suma de categorías.`, 'info');
        }
    } else if (formData.entradasTotales !== '' && parseInt(formData.entradasTotales, 10) <= 0 && formData.entradasTotales !== '0') {
         showModal('Error en Cupo', 'El cupo total debe ser > 0 o vacío (ilimitado).', 'warning'); return;
    }
    
    // Validaciones Generales (existentes)
    if (formData.verificacionEdad && (!formData.edadMinima || parseInt(formData.edadMinima, 10) <= 0)) { showModal('Error', 'Ingresa una edad mínima válida > 0.', 'error'); return; }
    if (!formData.fotoEvento) { showModal('Error', 'Debes seleccionar una foto para el evento.', 'warning'); return; }

    // --- VALIDACIONES DE VERIFICACIÓN ELIMINADAS ---
    // (Ya no se piden aquí)
    
    // Validaciones de Capacidad y Contacto (existentes)
    const capacidadNum = parseInt(formData.capacidadMaximaHabilitada, 10);
    if (!capacidadNum || capacidadNum <= 0) {
        showModal('Error en Datos', 'Debes ingresar una Capacidad Máxima Habilitada válida y mayor a 0.', 'error'); return;
    }
    if (!formData.contactoPublico.trim()) {
        showModal('Error en Datos', 'Debes ingresar un Contacto Público para consultas del evento.', 'error'); return;
    }

    // Validación Cruzada: Cupo de Venta vs Capacidad Máxima (existente)
    let cupoReal = 0;
    if (formData.cobraEntrada) {
        const cupoCalculado = formData.tiposEntrada.reduce((total, tipo) => total + (parseInt(tipo.cupo, 10) || 0), 0);
        cupoReal = (cupoCalculado > 0) ? cupoCalculado : (parseInt(formData.entradasTotales, 10) || 0);
    } else {
         cupoReal = parseInt(formData.entradasTotales, 10) || 0;
    }
    if (cupoReal > 0 && cupoReal > capacidadNum) {
        showModal('Error de Cupo', `El cupo total a la venta (${cupoReal}) no puede superar la capacidad máxima habilitada del lugar (${capacidadNum}).`, 'error'); return;
    }

    // Preparar datos para API
    const dataParaApi = new FormData();
    Object.keys(formData).forEach(key => {
        if (key === 'tiposEntrada') {
            dataParaApi.append(key, JSON.stringify(formData[key]));
        } else if (key !== 'fotoPreview' && key !== 'comprobanteNombre') {
             dataParaApi.append(key, formData[key]);
        }
    });

    console.log('Enviando datos del evento (con verificación):', Object.fromEntries(dataParaApi));

    // CREAR EVENTO PRIMERO
    try {
        if (!authUser?.id) { throw new Error('Usuario no encontrado'); }

        const payload = {
          publicadorId: authUser.id,
          lugarId: formData.idLugarSeleccionado,
          titulo: formData.titulo,
          contenido: formData.descripcion,
          fechaEvento: formData.fechaEvento,
          horaEvento: formData.fechaEvento
            ? new Date(formData.fechaEvento).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
            : '',
          genero: formData.tipoEvento, // ahora tipoEvento = género
          etiquetas: [formData.tipoEvento, lugarActual?.tipo].filter(Boolean),
          entradasTotales: parseInt(formData.entradasTotales, 10) || 0,
          entradasDisponibles: parseInt(formData.entradasTotales, 10) || 0,
          visible: formData.visible,

          // --- NUEVO: campos adicionales para el backend ---
          cobraEntrada: !!formData.cobraEntrada,
          tiposEntrada: (formData.tiposEntrada || []).map(t => ({
            nombre: (t.nombre || '').trim(),
            precio: t.precio === '' ? null : Number(t.precio),
            cupo: t.cupo === '' ? null : parseInt(t.cupo, 10)
          })),
          verificacionEdad: !!formData.verificacionEdad,
          edadMinima: formData.verificacionEdad ? parseInt(formData.edadMinima, 10) || null : null,
          capacidadMaximaHabilitada: parseInt(formData.capacidadMaximaHabilitada, 10) || null,
          linkUbicacion: (formData.linkUbicacion || '').trim(),
          contactoPublico: (formData.contactoPublico || '').trim(),
          esAccesible: !!formData.esAccesible,
          aceptaMercadoPago: !!formData.aceptaMercadoPago,
          generaQrUnico: !!formData.generaQrUnico,
          tieneColaboradores: !!formData.tieneColaboradores,
          colaboradoresTexto: (formData.colaboradoresTexto || '').trim()
        };

        const response = await fetch('http://localhost:8090/api/publicaciones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error('Error al crear evento');
        const eventoCreado = await response.json();

        // SUBIR IMAGEN DE PORTADA (MinIO en backend)
        if (formData.fotoEvento && eventoCreado.id) {
          const formDataPortada = new FormData();
          formDataPortada.append('archivo', formData.fotoEvento);

          const uploadResponse = await fetch(
            `http://localhost:8090/api/publicaciones/${eventoCreado.id}/portada`,
            { method: 'POST', body: formDataPortada, credentials: 'include' }
          );
          if (!uploadResponse.ok) console.error('Error al subir portada del evento');
        }

        showModal('Evento Creado', `El evento "${formData.titulo}" ha sido creado.`, 'success');
        setTimeout(() => navigate('/vista-admin-boliche'), 1500);
    } catch (error) {
        console.error('Error:', error);
        showModal('Error', 'No se pudo crear el evento.', 'error');
    }
  };

  return (
    <div className="crear-evento-page-container">
      <div className="admin-panel__header">
        <h1><i className="fas fa-plus-circle"></i> Crear Nuevo Evento</h1>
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
                    {lugaresVerificados.map(lugar => (
                        <option key={lugar.id} value={lugar.id}>
                            {lugar.nombre} ({lugar.direccion})
                        </option>
                    ))}
                </select>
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
                  {(formData.idLugarSeleccionado
                    ? (GENEROS_POR_TIPO_LUGAR[lugarActual?.tipo || 'Otro'] || GENEROS_TODOS)
                    : []
                  ).map(g => (<option key={g} value={g}>{g}</option>))}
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
                <label htmlFor="fotoEventoInput">Foto del Evento (Poster) *</label>
                <label htmlFor="fotoEventoInput" className="file-upload-button">
                    <i className="fas fa-upload"></i> {formData.fotoEvento ? formData.fotoEvento.name : '   Seleccionar Imagen'}
                </label>
                <input type="file" id="fotoEventoInput" name="fotoEvento" accept="image/*" onChange={handleChange} required style={{ display: 'none' }}/>
                {formData.fotoPreview && (
                  <div className="image-preview-container">
                    <img src={formData.fotoPreview} alt="Vista previa" className="image-preview" />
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
                     <div key={tipo.id || index} className="tipo-entrada-item">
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

             {/* Tarjeta: Publicación (sin cambios) */}
             <div className="form-card">
                 <h2><i className="fas fa-eye"></i> Publicación</h2>
                  <div className="admin-panel__form-group inline-group">
                    <label htmlFor="visible">Visible en la web:</label>
                    <label className="switch"> <input type="checkbox" id="visible" name="visible" checked={formData.visible} onChange={handleChange} /> <span className="slider round"></span> </label>
                    <span>{formData.visible ? 'Publicado' : 'Guardado (Borrador)'}</span>
                 </div>
                 <p className="form-hint">
                     {formData.visible ? 'El evento será visible públicamente.' : 'El evento se guardará como borrador.'}
                 </p>
             </div>
          </div> {/* Fin Columna Derecha */}
        </div> {/* Fin del form-grid-layout */}

        {/* --- Acciones (sin cambios) --- */}
        <div className="admin-panel__form-actions">
           <button type="submit" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-save"></i> Crear Evento </button>
           <Link to="/vista-admin-boliche" className="admin-panel__btn admin-panel__btn--secondary"> <i className="fas fa-times"></i> Cancelar </Link>
        </div>
      </form>
    </div>
  );
}

export default CrearEventoBoliche;