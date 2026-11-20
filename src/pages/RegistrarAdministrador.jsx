import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../css/Login-and-Register/RegistrarAdministrador.css";
import { ModalContext } from "../context/ModalContext";
import { apiFetch } from '../services/api';

// --- NUEVO: Array con las categorías de la imagen ---
const tiposDeRubro = [
  "Bares",
  "Boliches",
  "Festivales",
  "Stand Ups",
  "Conciertos",
  "Obras de Teatro",
  "Degustaciones",
  "Restaurantes",
  "Centros Culturales",
  "Ferias",
  "Cine al Aire Libre",
  "Museos",
  "Peñas",
  "Cines",
  "Casinos",
  "Bodegas"
];
// --- FIN NUEVO ---

function RegistrarAdministrador() {
  const { showModal } = useContext(ModalContext);
  const { validarSesion } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    // Paso 1
    nombre: "",
    apellido: "",
    fechaNacimiento: "",
    dni: "",
    dniFrente: null,
    dniDorso: null,
    // Paso 2
    nombreOrganizacion: "",
    cuit: "",
    rubro: "", // Este campo ahora será un select
    constanciaAfipImg: null,
    direccionLugar: "", 
    comprobanteLugar: null, 
    // Paso 3
    email: "",
    celular: "",
    sitioWeb: "",
    // Paso 4
    password: "",
    confirmPassword: "",
    username: "",
  });
  
  // Previews de Imágenes
  const [dniFrentePreview, setDniFrentePreview] = useState(null);
  const [dniDorsoPreview, setDniDorsoPreview] = useState(null);
  const [constanciaAfipImgPreview, setConstanciaAfipImgPreview] = useState(null);
  const [comprobanteLugarNombre, setComprobanteLugarNombre] = useState(null); 
  
  const [cargando, setCargando] = useState(false);
  const totalSteps = 4;

  // Asumo que tienes una función registerAdmin en tu AuthContext
  // const { registerAdmin } = useAuth(); 
  const navigate = useNavigate();

  // (Simulación de registerAdmin si no existe en el contexto)
   const registerAdmin = async (datos) => {
     console.log("Datos de registro (simulado):", datos);
     await new Promise(resolve => setTimeout(resolve, 1000));
     return { exito: true, usuario: { id: 'simulado123' } };
   };

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;

    if (type === "file") {
      const file = files[0];
      if (!file) return; 

      if (name === "comprobanteLugar") {
        if (!file.type.startsWith("image/") && file.type !== 'application/pdf') {
             showModal("Archivo Inválido", "Sube una imagen (JPG, PNG) o un PDF.", "error");
             e.target.value = null; return;
        }
        setFormData((prevData) => ({
          ...prevData,
          [name]: file,
        }));
        setComprobanteLugarNombre(file.name); 
        return; 
      }

      if (!file.type.startsWith("image/")) {
        showModal("Archivo Inválido", "Por favor, selecciona un archivo de imagen (JPG, PNG, etc.).", "error");
        e.target.value = null; 
        return;
      }
      
      setFormData((prevData) => ({
        ...prevData,
        [name]: file,
      }));

      const reader = new FileReader();
      reader.onloadend = () => {
        switch (name) {
          case "dniFrente":
            setDniFrentePreview(reader.result);
            break;
          case "dniDorso":
            setDniDorsoPreview(reader.result);
            break;
          case "constanciaAfipImg": 
            setConstanciaAfipImgPreview(reader.result);
            break;
          default:
            break;
        }
      };
      reader.readAsDataURL(file); 

    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    }
  };


  const nextStep = () => {
    if (currentStep === 4 && formData.password !== formData.confirmPassword) {
      showModal(
        "Contraseñas no Coinciden",
        "Las contraseñas ingresadas no coinciden.",
        "error",
      );
      return;
    }
    if (currentStep < totalSteps) {
      setCurrentStep((prevStep) => prevStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prevStep) => prevStep - 1);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      showModal("Contraseñas no Coinciden", "Las contraseñas ingresadas no coinciden.", "error");
      return;
    }

    setCargando(true);

    const datosRegistro = {
      nombre: formData.nombre,
      apellido: formData.apellido,
      dni: formData.dni,
      fechaNacimiento: formData.fechaNacimiento,
      nombreOrganizacion: formData.nombreOrganizacion,
      cuit: formData.cuit,
      rubro: formData.rubro,
      direccionLugar: formData.direccionLugar,
      sitioWeb: formData.sitioWeb || "",
      email: formData.email,
      celular: formData.celular,
      username: formData.username,
      password: formData.password,
      localidad: "CAPITAL",
    };

    try {
      // PRIMERO: Registrar administrador (crea Usuario, Administrador y Lugar)
      const response = await apiFetch('/auth/register-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(datosRegistro)
      });

      const resultado = await response.json();

      if (resultado.exito && resultado.usuario) {
        const adminId = resultado.usuario.administradorId;
        const lugarId = resultado.usuario.lugarPrincipalId;
        console.log('Admin registrado con ID:', adminId);
        console.log('Lugar principal creado con ID:', lugarId);

        // SEGUNDO: Subir documentos del administrador
        const uploadTasks = [];

        if (formData.dniFrente) {
          const formDataDniFrente = new FormData();
          formDataDniFrente.append('archivo', formData.dniFrente);
          uploadTasks.push(
            apiFetch(`/administradores/${adminId}/dni-frente`, {
              method: 'POST', 
              body: formDataDniFrente, 
              credentials: 'include'
            }).then(res => ({ type: 'DNI Frente', res }))
          );
        }

        if (formData.dniDorso) {
          const formDataDniDorso = new FormData();
          formDataDniDorso.append('archivo', formData.dniDorso);
          uploadTasks.push(
            apiFetch(`/administradores/${adminId}/dni-dorso`, {
              method: 'POST', 
              body: formDataDniDorso, 
              credentials: 'include'
            }).then(res => ({ type: 'DNI Dorso', res }))
          );
        }
        
        if (formData.constanciaAfipImg) {
          const formDataConstancia = new FormData();
          formDataConstancia.append('archivo', formData.constanciaAfipImg);
          uploadTasks.push(
            apiFetch(`/administradores/${adminId}/constancia-afip-img`, {
              method: 'POST', 
              body: formDataConstancia, 
              credentials: 'include'
            }).then(res => ({ type: 'Constancia AFIP', res }))
          );
        }

        // TERCERO: Subir comprobante del lugar
        if (formData.comprobanteLugar) {
          const formDataComprobante = new FormData();
          formDataComprobante.append('archivo', formData.comprobanteLugar);
          uploadTasks.push(
            apiFetch(`/lugares/${lugarId}/comprobante-domicilio`, {
              method: 'POST', 
              body: formDataComprobante, 
              credentials: 'include'
            }).then(res => ({ type: 'Comprobante Lugar', res }))
          );
        }

        try {
          const results = await Promise.all(uploadTasks);
          let uploadError = false;

          results.forEach(result => {
            if (!result.res.ok) {
              console.error(`Error al subir ${result.type}`);
              uploadError = true;
            } else {
              console.log(`✓ ${result.type} subido correctamente`);
            }
          });

          // Recargar el usuario del contexto (con roles GERENTE) antes de navegar al panel
          await validarSesion();

          if (uploadError) {
             showModal(
               "Registro Exitoso (con errores)",
               "Tu solicitud fue enviada, pero hubo un error al subir algunos documentos.",
               "warning",
               () => navigate("/vista-admin-boliche") 
             );
          } else {
            showModal(
              "¡Solicitud enviada correctamente!", 
              "Tu cuenta de administrador está pendiente de aprobación. Recibirás un email cuando sea activada.",
              "success",
              () => navigate("/vista-admin-boliche") 
            );
          }

        } catch (uploadError) {
          console.error('Error en Promise.all:', uploadError);
          await validarSesion();
          showModal(
            "Error de Subida", 
            "Tu cuenta fue creada, pero los documentos no se pudieron subir.", 
            "warning", 
            () => navigate("/vista-admin-boliche")
          );
        }

      } else {
        showModal("Error", resultado.mensaje || "Error desconocido", "error");
      }
    } catch (error) {
      console.error('Error general:', error);
      showModal("Error", error.message || "Error de conexión", "error");
    }

    setCargando(false);
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1: // (Sin cambios)
        return (
          formData.nombre.trim() !== "" &&
          formData.apellido.trim() !== "" &&
          formData.fechaNacimiento.trim() !== "" &&
          formData.dni.trim() !== "" &&
          formData.dniFrente !== null &&
          formData.dniDorso !== null
        );
      case 2: // (Validación de 'rubro' ya funciona)
        return (
          formData.nombreOrganizacion.trim() !== "" &&
          formData.cuit.trim() !== "" &&
          formData.rubro.trim() !== "" && // <-- Esta validación funciona para el select
          formData.constanciaAfipImg !== null &&
          formData.direccionLugar.trim() !== "" && 
          formData.comprobanteLugar !== null 
        );
      case 3: // (Sin cambios)
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return (
          emailRegex.test(formData.email.trim()) &&
          formData.celular.trim() !== ""
        );
      case 4: // (Sin cambios)
        return (
          formData.username.trim() !== "" &&
          formData.password.trim().length >= 8 &&
          formData.confirmPassword.trim() !== ""
        );
      default:
        return false;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: // --- PASO 1 (SIN CAMBIOS) ---
        return (
          <>
            <h2>Ingresa tus datos personales</h2>
            <div className="input-wrapper">
              <i className="bi bi-person input-icon"></i>
              <input
                className="input nombre"
                type="text"
                placeholder="Nombre"
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-person input-icon"></i>
              <input
                className="input apellido"
                type="text"
                placeholder="Apellido"
                name="apellido"
                value={formData.apellido}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-person-vcard input-icon"></i>
              <input
                className="input dni"
                type="number"
                placeholder="DNI"
                name="dni"
                value={formData.dni}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-calendar-event input-icon"></i>
              <input
                className="input fecha-nacimiento"
                type="text"
                onFocus={(e) => (e.target.type = "date")}
                onBlur={(e) => {
                  if (!e.target.value) e.target.type = "text";
                }}
                placeholder="Fecha de Nacimiento"
                name="fechaNacimiento"
                value={formData.fechaNacimiento}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>

            <p className="dni-upload-title">Adjunta tu DNI (Frente y Dorso)</p>
            <div className="dni-upload-container">
              <label htmlFor="dniFrenteInput" className="dni-upload-box">
                {dniFrentePreview ? (
                  <img
                    src={dniFrentePreview}
                    alt="DNI Frente"
                    className="dni-preview"
                  />
                ) : (
                  <>
                    <i className="bi bi-person-vcard"></i>
                    <span>Subir Frente</span>
                  </>
                )}
              </label>
              <input
                id="dniFrenteInput"
                type="file"
                accept="image/*"
                name="dniFrente"
                onChange={handleChange}
                style={{ display: "none" }}
              />

              <label htmlFor="dniDorsoInput" className="dni-upload-box">
                {dniDorsoPreview ? (
                  <img
                    src={dniDorsoPreview}
                    alt="DNI Dorso"
                    className="dni-preview"
                  />
                ) : (
                  <>
                    <i className="bi bi-person-vcard-fill"></i>
                    <span>Subir Dorso</span>
                  </>
                )}
              </label>
              <input
                id="dniDorsoInput"
                type="file"
                accept="image/*"
                name="dniDorso"
                onChange={handleChange}
                style={{ display: "none" }}
              />
            </div>
          </>
        );
      case 2: // --- PASO 2 (MODIFICADO) ---
        return (
          <>
            <h2>Datos de la Organización y Lugar</h2>
            <div className="input-wrapper">
              <i className="bi bi-building input-icon"></i>
              <input
                className="input"
                type="text"
                placeholder="Nombre de la Organización"
                name="nombreOrganizacion"
                value={formData.nombreOrganizacion}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-file-earmark-text input-icon"></i>
              <input
                className="input"
                type="text"
                placeholder="CUIT"
                name="cuit"
                value={formData.cuit}
                onChange={handleChange}
              />
            </div>
            
            {/* --- CAMBIO: INPUT A SELECT --- */}
            <div className="input-wrapper">
              <i className="bi bi-tag input-icon"></i>
              <select 
                className="input" 
                name="rubro" 
                value={formData.rubro} 
                onChange={handleChange}
                required
              >
                <option value="" disabled>Selecciona un rubro...</option>
                {tiposDeRubro.map(rubro => (
                  <option key={rubro} value={rubro}>{rubro}</option>
                ))}
              </select>
            </div>
            {/* --- FIN DEL CAMBIO --- */}
            
            <label htmlFor="constanciaAfipImgInput" className="profile-pic-label" style={{ borderRadius: '10px', width: '90%', height: '100px' }}>
              {constanciaAfipImgPreview ? (
                <img
                  src={constanciaAfipImgPreview}
                  alt="Vista previa Constancia"
                  className="profile-pic-preview"
                />
              ) : (
                <>
                  <i className="bi bi-file-earmark-image"></i> 
                  <span>Subir foto de Constancia AFIP</span>
                </>
              )}
            </label>
            <input
              id="constanciaAfipImgInput"
              type="file"
              accept="image/*"
              name="constanciaAfipImg"
              onChange={handleChange}
              style={{ display: "none" }}
            />
            
            <h3 className="form-subtitle">Verificación del Establecimiento Principal</h3>

            <div className="input-wrapper">
              <i className="bi bi-geo-alt input-icon"></i>
              <input
                className="input"
                type="text"
                placeholder="Dirección Completa del Lugar *"
                name="direccionLugar"
                value={formData.direccionLugar}
                onChange={handleChange}
              />
            </div>

            <div className="admin-panel__form-group" style={{width: '90%', margin: '0 auto 15px auto'}}>
                <label htmlFor="comprobanteInput" className="file-upload-button">
                    <i className="bi bi-file-earmark-check"></i> 
                    {comprobanteLugarNombre ? 'Comprobante Cargado' : 'Subir Comprobante de Domicilio *'}
                </label>
                <input 
                  type="file" id="comprobanteInput" name="comprobanteLugar" 
                  accept=".pdf,.jpg,.jpeg,.png" 
                  onChange={handleChange} required style={{ display: 'none' }}
                />
                
                {comprobanteLugarNombre && (
                  <div className="file-name-preview">
                    <i className="bi bi-file-earmark-text"></i> {comprobanteLugarNombre}
                  </div>
                )}
                 <p className="form-hint">
                    Boleta de servicio (luz, agua) o habilitación (PDF, JPG, PNG).
                 </p>
            </div>
          </>
        );
      case 3: // --- PASO 3 (SIN CAMBIOS) ---
        return (
          <>
            <h2>Información de Contacto</h2>
            <div className="input-wrapper">
              <i className="bi bi-envelope input-icon"></i>
              <input
                className="input"
                type="email"
                placeholder="Correo electrónico (Empresarial)"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-phone input-icon"></i>
              <input
                className="input"
                type="tel"
                placeholder="Número de celular (Empresarial)"
                name="celular"
                value={formData.celular}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-globe input-icon"></i>
              <input
                className="input"
                type="text"
                placeholder="Sitio Web (Opcional)"
                name="sitioWeb"
                value={formData.sitioWeb}
                onChange={handleChange}
              />
            </div>
          </>
        );
      case 4: // --- PASO 4 (SIN CAMBIOS) ---
        return (
          <>
            <h2>Crea tu Cuenta de Administrador</h2>
             <div className="input-wrapper">
              <i className="bi bi-at input-icon"></i>
              <input
                className="input nombre-de-usuario"
                type="text"
                placeholder="Nombre de usuario"
                name="username"
                value={formData.username}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-lock input-icon"></i>
              <input
                className="input input-contraseña"
                type={showPassword ? "text" : "password"}
                placeholder="Contraseña (mín. 8 caracteres)"
                name="password"
                value={formData.password}
                onChange={handleChange}
              />
              <i
                className={`bi ${
                  showPassword ? "bi-eye-slash" : "bi-eye"
                } password-toggle-icon`}
                onClick={() => setShowPassword(!showPassword)}
              ></i>
            </div>
            <div className="input-wrapper">
              <i className="bi bi-lock input-icon"></i>
              <input
                className="input input-contraseña-confirm"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirma tu Contraseña"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
              />
              <i
                className={`bi ${
                  showConfirmPassword ? "bi-eye-slash" : "bi-eye"
                } password-toggle-icon`}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              ></i>
            </div>
            {formData.password &&
              formData.confirmPassword &&
              formData.password !== formData.confirmPassword && (
                <p className="error-mensaje">Las contraseñas no coinciden</p>
              )}
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className="fondo">
        <header className="login-header" id="headernone">
          {/* ... (header sin cambios) ... */}
          <div className="inicio-cuenta-header">
            <Link to="/">
              <img
                className="logo-inicio-header"
                src="/img/paletaenverde.png"
                alt="Logo paleta"
              />
            </Link>
            <Link to="/login">
              <button className="login-btn white-btn">Iniciar sesión</button>
            </Link>
            <Link to="/registro">
              <button className="register-btn dark-btn">Registrarse</button>
            </Link>
          </div>
        </header>

        <div className="inicio inicio-multistep">
          <img
            className="logo-inicio"
            src="/img/paletaenverde.png"
            alt="Logo paleta"
          />

          <div className="form-title">
            <h2>Registro de Administrador</h2>
            <p>
              <span>Comencemos.</span> Publica y gestiona tus eventos.
            </p>
          </div>

          <div className="progress-bar">
            {[...Array(totalSteps)].map((_, index) => (
              <div
                key={index}
                className={`progress-step ${
                  index + 1 <= currentStep ? "active" : ""
                }`}
              >
                {index + 1}
              </div>
            ))}
            <div
              className="progress-line"
              style={{
                width: `${((currentStep - 1) / (totalSteps - 1)) * 100}%`,
              }}
            ></div>
          </div>
          
          <form
            className="formulario formulario-multistep"
            onSubmit={handleSubmit}
          >
            <div className="step-content">{renderStepContent()}</div>

            <div className="navigation-buttons">
              {currentStep < totalSteps ? (
                <button
                  type="button"
                  onClick={nextStep}
                  className="btn-next"
                  disabled={!isStepValid()}
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={!isStepValid() || cargando}
                >
                  
                  {cargando ? "Enviando solicitud..." : "Enviar solicitud"}
                </button>
              )}
              {currentStep > 1 && (
                <button type="button" onClick={prevStep} className="btn-prev">
                  Anterior
                </button>
              )}
            </div>
            <Link to="/login" className="link-login-alt">
              Ya tengo cuenta
            </Link>
          </form>
        </div>
      </div>
    </>
  );
}

export default RegistrarAdministrador;