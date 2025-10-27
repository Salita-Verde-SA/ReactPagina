import React, { useState, useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import '../css/Login-and-Register/RegistrarseBoliche.css'; // Usamos el mismo CSS que pediste
import { ModalContext } from '../App'; // Importa el contexto

function RegistrarBoliche() {
    const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
        // Paso 1: Datos del Responsable
        nombreResponsable: '',
        apellidoResponsable: '',
        email: '',
        celular: '',
        // Paso 2: Datos del Boliche
        nombreFantasia: '',
        razonSocial: '',
        cuit: '',
        direccion: '',
        // Paso 3: Verificación Legal
        tipoDocumento: '', // 'habilitacion', 'afip', 'servicio'
        documentoVerificacion: null, // El archivo de la "boleta"
        // Paso 4: Cuenta y Perfil
        username: '',
        password: '',
        confirmPassword: '',
        logoBoliche: null // Foto de perfil/logo del boliche
    });

    // Estados para previsualización
    const [logoPreview, setLogoPreview] = useState(null);
    const [documentoPreviewName, setDocumentoPreviewName] = useState(null); // Solo mostraremos el nombre del archivo

    const totalSteps = 4; // Mantenemos 4 pasos

    const handleChange = (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            const file = files[0];
            setFormData(prevData => ({
                ...prevData,
                [name]: file // 'documentoVerificacion' o 'logoBoliche'
            }));

            // Crear previsualización
            if (file) {
                if (name === 'logoBoliche') {
                    // Previsualización de imagen para el logo
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        setLogoPreview(reader.result);
                    };
                    reader.readAsDataURL(file);
                } else if (name === 'documentoVerificacion') {
                    // Solo guardamos el nombre del archivo para mostrar
                    setDocumentoPreviewName(file.name);
                }
            } else {
                // Limpiar previsualización si se cancela
                if (name === 'logoBoliche') {
                    setLogoPreview(null);
                } else if (name === 'documentoVerificacion') {
                    setDocumentoPreviewName(null);
                }
            }
        } else {
            // Manejo de inputs de texto y select
            setFormData(prevData => ({
                ...prevData,
                [name]: value
            }));
        }
    };

    const nextStep = () => {
        if (currentStep < totalSteps) {
            setCurrentStep(prevStep => prevStep + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(prevStep => prevStep - 1);
        }
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            // Reemplaza alert con showModal
            showModal("Contraseñas no Coinciden", "Las contraseñas ingresadas no coinciden. Por favor, verifica.", "error");
            return;
        }

        // Aquí crearías un FormData para enviar los archivos
        const dataParaApi = new FormData();
        Object.keys(formData).forEach(key => {
            dataParaApi.append(key, formData[key]);
        });

        console.log('Registrando boliche con:', formData);
        // console.log('Datos para API:', dataParaApi); // Descomenta para ver el FormData

        // Aquí iría la lógica para enviar dataParaApi a tu backend
        // Reemplaza alert con showModal
        showModal(
            "Registro Enviado",
            "¡Tu solicitud de registro ha sido enviada! Recibirás una notificación cuando sea verificada.",
            "success"
        );
         // Aquí podrías redirigir al usuario o limpiar el formulario
         // Ejemplo: setTimeout(() => navigate('/login'), 3000);
    };

    // Validación para cada paso
    const isStepValid = () => {
        switch (currentStep) {
            case 1:
                return formData.nombreResponsable.trim() !== '' && formData.apellidoResponsable.trim() !== '' && formData.email.trim() !== '' && formData.celular.trim() !== '';
            case 2:
                return formData.nombreFantasia.trim() !== '' && formData.razonSocial.trim() !== '' && formData.cuit.trim() !== '' && formData.direccion.trim() !== '';
            case 3:
                // Requiere seleccionar un tipo Y subir un archivo
                return formData.tipoDocumento.trim() !== '' && formData.documentoVerificacion !== null;
            case 4:
                // El logo puede ser opcional, pero el usuario y contraseña no
                return formData.username.trim() !== '' && formData.password.trim() !== '' && formData.confirmPassword.trim() !== '';
            default:
                return false;
        }
    };

    // Renderizado condicional de los pasos
    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <>
                        <h2>Ingresa los datos del Responsable</h2>
                        <input className="input" type="text" placeholder="Nombre del Responsable" name="nombreResponsable" value={formData.nombreResponsable} onChange={handleChange} />
                        <input className="input" type="text" placeholder="Apellido del Responsable" name="apellidoResponsable" value={formData.apellidoResponsable} onChange={handleChange} />
                        <input className="input" type="email" placeholder="Email de contacto" name="email" value={formData.email} onChange={handleChange} />
                        <input className="input" type="tel" placeholder="Celular de contacto" name="celular" value={formData.celular} onChange={handleChange} />
                    </>
                );
            case 2:
                return (
                    <>
                        <h2>Información del Negocio</h2>
                        <input className="input" type="text" placeholder="Nombre de Fantasía (del Boliche)" name="nombreFantasia" value={formData.nombreFantasia} onChange={handleChange} />
                        <input className="input" type="text" placeholder="Razón Social" name="razonSocial" value={formData.razonSocial} onChange={handleChange} />
                        <input className="input" type="text" placeholder="CUIT (ej: 30-12345678-9)" name="cuit" value={formData.cuit} onChange={handleChange} />
                        <input className="input" type="text" placeholder="Dirección Completa" name="direccion" value={formData.direccion} onChange={handleChange} />
                    </>
                );
            case 3:
                return (
                    <>
                        <h2>Verificación Legal del Negocio</h2>
                        <p>Sube un documento (boleta de servicio, habilitación municipal, constancia de AFIP) para verificar tu negocio.</p>
                        <select className="input" name="tipoDocumento" value={formData.tipoDocumento} onChange={handleChange}>
                            <option value="">Selecciona el tipo de documento...</option>
                            <option value="habilitacion">Habilitación Municipal</option>
                            <option value="afip">Constancia de AFIP</option>
                            <option value="servicio">Boleta de Servicio (Luz, Agua, etc.)</option>
                            <option value="otro">Otro documento legal</option>
                        </select>
                        {/* Botón personalizado para subir archivo */}
                        <label htmlFor="documentoInput" className="file-label"> {/* Puedes crear un estilo .file-label */}
                           {documentoPreviewName ? `Archivo: ${documentoPreviewName}` : 'Seleccionar Documento'}
                        </label>
                        <input
                            id="documentoInput"
                            className="input"
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png" // Aceptar PDFs e imágenes
                            name="documentoVerificacion"
                            onChange={handleChange}
                            style={{ display: 'none' }} // Ocultar el input real
                        />
                    </>
                );
            case 4:
                return (
                    <>
                        <h2>Configura la Cuenta y Perfil</h2>
                        <input className="input" type="text" placeholder="Nombre de usuario (para iniciar sesión)" name="username" value={formData.username} onChange={handleChange} />
                        <input className="input" type="password" placeholder="Contraseña" name="password" value={formData.password} onChange={handleChange} />
                        <input className="input" type="password" placeholder="Confirma tu Contraseña" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} />
                        {/* Mensaje de error si no coinciden (ya no se muestra aquí, se usa modal) */}
                        {/* {formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword && (
                            <p className="error-mensaje">Las contraseñas no coinciden</p>
                        )} */}

                        {/* Reutilizamos la lógica de la foto de perfil para el logo */}
                        <label htmlFor="logoInput" className="profile-pic-label">
                            {logoPreview ? (
                                <img src={logoPreview} alt="Vista previa" className="profile-pic-preview" />
                            ) : (
                                <span>Subir Logo del Boliche (Opcional)</span>
                            )}
                        </label>
                        <input
                            id="logoInput"
                            className="input profile-pic-input"
                            type="file"
                            accept="image/*"
                            name="logoBoliche"
                            onChange={handleChange}
                            style={{ display: 'none' }}
                        />
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <>
            <div className="fondo">
                {/* Header (asumo que quieres el mismo) */}
                <header className="login-header" id="headernone">
                    <div className="inicio-cuenta-header">
                        <Link to="/"> <img className="logo-inicio-header" src="/img/paletaenverde.png" alt="Logo paleta" /> </Link>
                        <Link to="/login"> <button className="login-btn white-btn">Iniciar sesión</button> </Link>
                        {/* Podrías cambiar "Registrarse" por "Registro Usuario" y añadir "Registro Boliche" */}
                        <Link to="/registro"> <button className="register-btn dark-btn">Registrarse</button> </Link>
                    </div>
                </header>

                <div className="inicio inicio-multistep registro-boliche-container">
                    <img className="logo-inicio" src="/img/paletaenverde.png" alt="Logo paleta" />

                    {/* Título dinámico para el formulario */}
                    <h1>Registrar Boliche</h1>

                    {/* Barra de Progreso (idéntica a la tuya) */}
                    <div className="progress-bar">
                        {[...Array(totalSteps)].map((_, index) => (
                             <div key={index} className={`progress-step ${index + 1 <= currentStep ? 'active' : ''}`}>
                                 {index + 1}
                             </div>
                        ))}
                        <div className="progress-line" style={{ width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%` }}></div>
                    </div>

                    <form className="formulario formulario-multistep" onSubmit={handleSubmit}>
                        {/* Contenido del paso actual */}
                        <div className="step-content">
                            {renderStepContent()}
                        </div>

                        {/* Botones de Navegación (lógica idéntica) */}
                        <div className="navigation-buttons">

                            {currentStep < totalSteps ? (
                                <button type="button" onClick={nextStep} className="btn-next" disabled={!isStepValid()}>
                                    Siguiente
                                </button>
                            ) : (
                                // Último paso: Botón de Crear Cuenta (Submit)
                                <button type="submit" className="btn-submit" disabled={!isStepValid()}>
                                    Enviar para Verificación
                                </button>
                            )}
                            {currentStep > 1 && (
                                <button type="button" onClick={prevStep} className="btn-prev">
                                    Anterior
                                </button>
                            )}
                        </div>
                        <Link to="/login" className="link-login-alt">Ya tengo cuenta</Link>
                    </form>
                </div>
            </div>
        </>
    );
}

export default RegistrarBoliche;