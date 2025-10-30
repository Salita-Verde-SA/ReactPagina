import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ModalContext } from '../App'; // Asegúrate que la ruta a ModalContext sea correcta
import '../css/AdminDeveloper/CrearEventoBoliche.css';

// Opciones predefinidas
const tiposEvento = [
  "Boliche", "Bar", "Festival", "Stand Up", "Concierto",
  "Obra de Teatro", "Degustacion", "Restaurant", "Centro Cultural",
  "Feria", "Cine al Aire Libre", "Museo", "Peña"
];
const generosMusicalesBoliche = [
  "Techno", "Cachengue", "Cumbia", "Techhouse", "Electronica", "Trap", "Reggaeton"
];
const tiposDegustacion = ["Vinos", "Cervezas", "Quesos", "Comida Regional", "Otro"];
const tiposRestaurant = ["Parrilla", "Sushi", "Italiana", "Mexicana", "Vegano", "Otro"];

function CrearEventoBoliche() {
  const { showModal } = useContext(ModalContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    fechaEvento: '',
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
    tipoEvento: '',
    subtipoEvento: '',
    // --- NUEVOS CAMPOS PARA VALIDACIÓN ---
    direccionLugar: '',
    cuitLugar: '',
    comprobanteLugar: null,
    comprobanteNombre: '', // Para mostrar el nombre del archivo
  });

  // Efecto para calcular cupo total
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
      
      if (name === 'fotoEvento') { // Lógica para poster del evento
        if (formData.fotoPreview) URL.revokeObjectURL(formData.fotoPreview);
        setFormData(prev => ({
          ...prev,
          fotoEvento: file,
          fotoPreview: file ? URL.createObjectURL(file) : null
        }));
      } else if (name === 'comprobanteLugar') { // NUEVA LÓGICA para comprobante
        setFormData(prev => ({
          ...prev,
          comprobanteLugar: file,
          comprobanteNombre: file ? file.name : '' // Guardamos solo el nombre
        }));
      }

    } else if (type === 'number') {
      const numValue = value === '' ? '' : Math.max(0, parseInt(value, 10) || 0);
      setFormData(prev => ({ ...prev, [name]: numValue }));
    } else if (name === 'tipoEvento') {
      setFormData(prev => ({ ...prev, tipoEvento: value, subtipoEvento: '' }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Handler para cambios en tipos de entrada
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

  // Añadir tipo de entrada
  const addTipoEntrada = () => {
    setFormData(prev => ({
      ...prev,
      tiposEntrada: [...prev.tiposEntrada, { id: Date.now(), nombre: '', precio: '', cupo: '' }]
    }));
  };

  // Eliminar tipo de entrada
  const removeTipoEntrada = (indexToRemove) => {
    if (formData.tiposEntrada.length <= 1) {
        showModal('Acción no permitida', 'Debe haber al menos un tipo de entrada si se cobra.', 'warning'); return;
    }
    setFormData(prev => ({
      ...prev,
      tiposEntrada: prev.tiposEntrada.filter((_, index) => index !== indexToRemove)
    }));
  };

  // Submit del formulario
  const handleSubmit = async (event) => {
    event.preventDefault();
    
    // Validaciones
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
    if (formData.verificacionEdad && (!formData.edadMinima || parseInt(formData.edadMinima, 10) <= 0)) { showModal('Error', 'Ingresa una edad mínima válida > 0.', 'error'); return; }
    if (!formData.fotoEvento) { showModal('Error', 'Debes seleccionar una foto para el evento.', 'warning'); return; }
    if (formData.tipoEvento === 'Boliche' && !formData.subtipoEvento) { showModal('Error', 'Selecciona un género musical.', 'warning'); return; }
    if (formData.tipoEvento === 'Degustacion' && !formData.subtipoEvento) { showModal('Error', 'Selecciona el tipo de degustación.', 'warning'); return; }
    if (formData.tipoEvento === 'Restaurant' && !formData.subtipoEvento) { showModal('Error', 'Selecciona el tipo de restaurant.', 'warning'); return; }

    // --- NUEVAS VALIDACIONES DE VERIFICACIÓN ---
    if (!formData.direccionLugar.trim() || !formData.cuitLugar.trim()) {
        showModal('Error en Verificación', 'Debes completar la Dirección y el CUIT del lugar.', 'error'); return;
    }
    if (!formData.comprobanteLugar) {
        showModal('Error en Verificación', 'Debes subir un comprobante de domicilio o habilitación.', 'warning'); return;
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
        const response = await fetch('http://localhost:8090/api/publicaciones', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({
                publicadorId: usuario.id, // ID del publicador autenticado
                titulo: formData.titulo,
                contenido: formData.descripcion,
                fechaEvento: formData.fechaEvento,
                // Extraer hora del datetime-local
                horaEvento: formData.fechaEvento ? new Date(formData.fechaEvento).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '',
                etiquetas: [formData.tipoEvento, formData.subtipoEvento].filter(Boolean),
                entradasTotales: parseInt(formData.entradasTotales) || 0,
                entradasDisponibles: parseInt(formData.entradasTotales) || 0,
                visible: formData.visible
            })
        });

        if (!response.ok) throw new Error('Error al crear evento');
        
        const eventoCreado = await response.json();
        console.log('Evento creado con ID:', eventoCreado.id);

        // SUBIR IMAGEN DE PORTADA SI EXISTE
        if (formData.fotoEvento && eventoCreado.id) {
            const formDataPortada = new FormData();
            formDataPortada.append('archivo', formData.fotoEvento);
            
            const uploadResponse = await fetch(
                `http://localhost:8090/api/publicaciones/${eventoCreado.id}/portada`,
                {
                    method: 'POST',
                    body: formDataPortada,
                    credentials: 'include'
                }
            );

            if (!uploadResponse.ok) {
                console.error('Error al subir portada del evento');
            }
        }

        showModal('Evento Creado', `El evento "${formData.titulo}" ha sido creado.`, 'success');
        setTimeout(() => navigate('/vista-admin-boliche'), 1500);
        
    } catch (error) {
        console.error('Error:', error);
        showModal('Error', 'No se pudo crear el evento.', 'error');
    }
  };

  // Renderiza opciones de subtipo
  const renderSubtipoOptions = () => {
        switch (formData.tipoEvento) {
            case 'Boliche': return ( <select id="subtipoEvento" name="subtipoEvento" value={formData.subtipoEvento} onChange={handleChange} required> <option value="">Selecciona género...</option> {generosMusicalesBoliche.map(gen => <option key={gen} value={gen}>{gen}</option>)} </select> );
            case 'Degustacion': return ( <select id="subtipoEvento" name="subtipoEvento" value={formData.subtipoEvento} onChange={handleChange} required> <option value="">Selecciona tipo...</option> {tiposDegustacion.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)} </select> );
            case 'Restaurant': return ( <select id="subtipoEvento" name="subtipoEvento" value={formData.subtipoEvento} onChange={handleChange} required> <option value="">Selecciona tipo...</option> {tiposRestaurant.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)} </select> );
            default: return null;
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
            
            {/* Tarjeta: Información Básica */}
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
              <div className="admin-panel__form-group">
                <label htmlFor="fechaEvento">Fecha y Hora *</label>
                <input type="datetime-local" id="fechaEvento" name="fechaEvento" value={formData.fechaEvento} onChange={handleChange} required />
              </div>
            </div>

            {/* Tarjeta: Categoría */}
            <div className="form-card">
              <h2><i className="fas fa-tag"></i> Categoría</h2>
              <div className="admin-panel__form-group">
                <label htmlFor="tipoEvento">Tipo de Evento *</label>
                <select id="tipoEvento" name="tipoEvento" value={formData.tipoEvento} onChange={handleChange} required>
                  <option value="">Selecciona un tipo...</option>
                  {tiposEvento.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
                </select>
              </div>
              {renderSubtipoOptions() && (
                <div className="admin-panel__form-group">
                  <label htmlFor="subtipoEvento">
                     {formData.tipoEvento === 'Boliche' && 'Género Musical *'}
                     {formData.tipoEvento === 'Degustacion' && 'Tipo de Degustación *'}
                     {formData.tipoEvento === 'Restaurant' && 'Tipo de Restaurant *'}
                     {formData.tipoEvento !== 'Boliche' && formData.tipoEvento !== 'Degustacion' && formData.tipoEvento !== 'Restaurant' && 'Detalle Adicional'}
                  </label>
                  {renderSubtipoOptions()}
                </div>
              )}
            </div>

            {/* --- NUEVA TARJETA: Verificación del Lugar --- */}
            <div className="form-card">
              <h2><i className="fas fa-building-check"></i> Verificación del Lugar</h2>
              <p className="form-hint" style={{ marginTop: '-1rem', marginBottom: '1.5rem' }}>
                Proporciona datos para validar la existencia y legitimidad del establecimiento.
              </p>

              <div className="admin-panel__form-group">
                <label htmlFor="direccionLugar">Dirección Completa *</label>
                <input 
                  type="text" id="direccionLugar" name="direccionLugar" 
                  value={formData.direccionLugar} onChange={handleChange} 
                  placeholder="Ej: Av. Siempreviva 742, Springfield" required 
                />
              </div>

              <div className="admin-panel__form-group">
                <label htmlFor="cuitLugar">CUIT del Establecimiento *</label>
                <input 
                  type="text" id="cuitLugar" name="cuitLugar" 
                  value={formData.cuitLugar} onChange={handleChange} 
                  placeholder="Ej: 30-12345678-9" required 
                />
              </div>

              <hr className="card-divider"/>

              <div className="admin-panel__form-group">
                <label htmlFor="comprobanteInput">Comprobante de Domicilio/Habilitación *</label>
                <label htmlFor="comprobanteInput" className="file-upload-button">
                    <i className="fas fa-file-invoice"></i> 
                    {formData.comprobanteNombre ? 'Archivo Cargado' : 'Subir Comprobante'}
                </label>
                <input 
                  type="file" id="comprobanteInput" name="comprobanteLugar" 
                  accept=".pdf,.jpg,.jpeg,.png" // Aceptar PDF e imágenes
                  onChange={handleChange} required style={{ display: 'none' }}
                />
                
                {/* Mostramos el nombre del archivo en lugar de una preview de imagen */}
                {formData.comprobanteNombre && (
                  <div className="file-name-preview">
                    <i className="fas fa-file-lines"></i> {formData.comprobanteNombre}
                  </div>
                )}
                 <p className="form-hint">
                    Sube una boleta de servicio (luz, agua), habilitación municipal o constancia de CUIT (PDF, JPG, PNG).
                </p>
              </div>
            </div>

             {/* Tarjeta: Multimedia y Extras */}
            <div className="form-card">
              <h2><i className="fas fa-image"></i> Multimedia y Extras</h2>
               <div className="admin-panel__form-group">
                <label htmlFor="fotoEventoInput">Foto del Evento (Poster) *</label>
                <label htmlFor="fotoEventoInput" className="file-upload-button">
                    <i className="fas fa-upload"></i> {formData.fotoEvento ? formData.fotoEvento.name : 'Seleccionar Imagen'}
                </label>
                <input type="file" id="fotoEventoInput" name="fotoEvento" accept="image/*" onChange={handleChange} required style={{ display: 'none' }}/>
                {formData.fotoPreview && (
                  <div className="image-preview-container">
                    <img src={formData.fotoPreview} alt="Vista previa" className="image-preview" />
                  </div>
                )}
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
            {/* Tarjeta: Entradas y Acceso */}
            <div className="form-card">
              <h2><i className="fas fa-ticket-alt"></i> Entradas y Acceso</h2>
              {/* Interruptor Cobrar Entrada */}
              <div className="admin-panel__form-group inline-group">
                <label htmlFor="cobraEntrada">¿Cobrar Entrada?</label>
                <label className="switch">
                  <input type="checkbox" id="cobraEntrada" name="cobraEntrada" checked={formData.cobraEntrada} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
                <span>{formData.cobraEntrada ? 'Sí' : 'No (Gratis)'}</span>
              </div>

               {/* Sección Tipos de Entrada */}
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
                    {/* Cupo Total */}
                    <div className="admin-panel__form-group">
                        <label htmlFor="entradasTotales"> Cupo Total General </label>
                        <input type="number" id="entradasTotales" name="entradasTotales" value={formData.entradasTotales} onChange={handleChange} min="0" placeholder="Calculado o Manual"
                            readOnly={formData.tiposEntrada.some(t => t.cupo !== '' && parseInt(t.cupo, 10) > 0)}
                            title={formData.tiposEntrada.some(t => t.cupo !== '' && parseInt(t.cupo, 10) > 0) ? "Calculado de categorías" : "Ingrese cupo total"} />
                    </div>
                    {/* Mercado Pago */}
                    <div className="admin-panel__form-group inline-group">
                        <label htmlFor="aceptaMercadoPago">Aceptar Mercado Pago:</label>
                        <label className="switch"> <input type="checkbox" id="aceptaMercadoPago" name="aceptaMercadoPago" checked={formData.aceptaMercadoPago} onChange={handleChange} /> <span className="slider round"></span> </label>
                        <span>{formData.aceptaMercadoPago ? 'Activado' : 'Desactivado'}</span>
                    </div>
                    {/* Interruptor para QR Único */}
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

               {/* Si es GRATIS */}
                {!formData.cobraEntrada && (
                    <div className="admin-panel__form-group">
                        <label htmlFor="entradasTotales">Cupo Total (Opcional, 0 = ilimitado)</label>
                        <input type="number" id="entradasTotales" name="entradasTotales" value={formData.entradasTotales} onChange={handleChange} min="0" placeholder="Ej: 500" />
                    </div>
                )}

              {/* Verificación Edad */}
              <hr className="card-divider"/>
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
            </div> {/* Fin Tarjeta Entradas y Acceso */}

             {/* Tarjeta: Publicación */}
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

        {/* --- Acciones --- */}
        <div className="admin-panel__form-actions">
           <button type="submit" className="admin-panel__btn admin-panel__btn--primary"> <i className="fas fa-save"></i> Crear Evento </button>
           <Link to="/vista-admin-boliche" className="admin-panel__btn admin-panel__btn--secondary"> <i className="fas fa-times"></i> Cancelar </Link>
        </div>
      </form>
    </div>
  );
}

export default CrearEventoBoliche;