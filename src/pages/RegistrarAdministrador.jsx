import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../css/Login-and-Register/RegistrarAdministrador.css";
import { ModalContext } from "../App";

function RegistrarAdministrador() {
  const { showModal } = useContext(ModalContext);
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
    rubro: "",
    constanciaAfipImg: null, // <-- CAMPO DE IMAGEN
    // Paso 3
    email: "",
    celular: "",
    sitioWeb: "",
    // Paso 4
    password: "",
    confirmPassword: "",
    username: "",
  });
  
  const [dniFrentePreview, setDniFrentePreview] = useState(null);
  const [dniDorsoPreview, setDniDorsoPreview] = useState(null);
  const [constanciaAfipImgPreview, setConstanciaAfipImgPreview] = useState(null); // <-- PREVIEW PARA IMAGEN
  
  const [cargando, setCargando] = useState(false);
  const totalSteps = 4;

  const { registerAdmin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;

    if (type === "file") {
      const file = files[0];
      if (!file) return; 

      // --- VALIDACIÓN DE TIPO IMAGEN ---
      if (!file.type.startsWith("image/")) {
        showModal("Archivo Inválido", "Por favor, selecciona un archivo de imagen (JPG, PNG, etc.).", "error");
        e.target.value = null; // Limpia el input
        return;
      }
      // --- FIN VALIDACIÓN ---
      
      setFormData((prevData) => ({
        ...prevData,
        [name]: file,
      }));

      // Lógica para mostrar vistas previas
      const reader = new FileReader();
      reader.onloadend = () => {
        switch (name) {
          case "dniFrente":
            setDniFrentePreview(reader.result);
            break;
          case "dniDorso":
            setDniDorsoPreview(reader.result);
            break;
          case "constanciaAfipImg": // <-- NUEVO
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

    const datosRegistroAdmin = {
      nombre: formData.nombre,
      apellido: formData.apellido,
      dni: formData.dni,
      fechaNacimiento: formData.fechaNacimiento,
      nombreOrganizacion: formData.nombreOrganizacion,
      cuit: formData.cuit,
      rubro: formData.rubro,
      sitioWeb: formData.sitioWeb || "",
      email: formData.email,
      celular: formData.celular,
      username: formData.username,
      password: formData.password,
      localidad: "CAPITAL",
    };

    try {
      const resultado = await registerAdmin(datosRegistroAdmin);

      if (resultado.exito && resultado.usuario) {
        const usuarioId = resultado.usuario.id;
        const uploadTasks = [];

        // Tarea DNI Frente
        const formDataDniFrente = new FormData();
        formDataDniFrente.append('archivo', formData.dniFrente);
        uploadTasks.push(
          fetch(`http://localhost:8090/api/usuarios/${usuarioId}/dni-frente`, {
            method: 'POST', body: formDataDniFrente, credentials: 'include'
          }).then(res => ({ type: 'DNI Frente', res }))
        );

        // Tarea DNI Dorso
        const formDataDniDorso = new FormData();
        formDataDniDorso.append('archivo', formData.dniDorso);
        uploadTasks.push(
          fetch(`http://localhost:8090/api/usuarios/${usuarioId}/dni-dorso`, {
            method: 'POST', body: formDataDniDorso, credentials: 'include'
          }).then(res => ({ type: 'DNI Dorso', res }))
        );
        
        // --- TAREA MODIFICADA: SUBIR IMAGEN DE CONSTANCIA AFIP ---
        const formDataConstancia = new FormData();
        formDataConstancia.append('archivo', formData.constanciaAfipImg);
        uploadTasks.push(
          fetch(`http://localhost:8090/api/usuarios/${usuarioId}/constancia-afip-img`, { // Endpoint asumido
            method: 'POST', body: formDataConstancia, credentials: 'include'
          }).then(res => ({ type: 'Imagen Constancia AFIP', res }))
        );

        try {
          const results = await Promise.all(uploadTasks);
          let uploadError = false;

          results.forEach(result => {
            if (!result.res.ok) {
              console.error(`Error al subir ${result.type}`);
              uploadError = true;
            }
          });

          if (uploadError) {
             showModal(
              "Registro Exitoso (con errores)",
              "Tu cuenta fue creada, pero hubo un error al subir los documentos.",
              "warning",
              () => navigate("/")
            );
          } else {
            showModal(
              "¡Solicitud Recibida!",
              "Tu cuenta de administrador está pendiente de aprobación. Recibirás un email cuando sea activada.",
              "success",
              () => navigate("/")
            );
          }

        } catch (uploadError) {
          showModal("Error de Subida", "Tu cuenta fue creada, pero no se pudieron subir las imágenes.", "warning", () => navigate("/"));
        }

      } else {
        showModal("Error", "Error de registro\n" + (resultado.mensaje || "Error desconocido"), "error");
      }
    } catch (error) {
      showModal("Error", "Error de registro\n" + error.message, "error");
    }

    setCargando(false);
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return (
          formData.nombre.trim() !== "" &&
          formData.apellido.trim() !== "" &&
          formData.fechaNacimiento.trim() !== "" &&
          formData.dni.trim() !== "" &&
          formData.dniFrente !== null &&
          formData.dniDorso !== null
        );
      case 2:
        return (
          formData.nombreOrganizacion.trim() !== "" &&
          formData.cuit.trim() !== "" &&
          formData.rubro.trim() !== "" &&
          formData.constanciaAfipImg !== null // <-- VALIDACIÓN CAMBIADA
        );
      case 3:
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return (
          emailRegex.test(formData.email.trim()) &&
          formData.celular.trim() !== ""
        );
      case 4:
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
      case 1:
        return (
          <>
            {/* ... (case 1 sin cambios) ... */}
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
      case 2:
        return (
          <>
            <h2>Datos de la Organización</h2>
            {/* ... (inputs de texto sin cambios) ... */}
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
            <div className="input-wrapper">
              <i className="bi bi-tag input-icon"></i>
              <input
                className="input"
                type="text"
                placeholder="Rubro (Ej: Música, Deporte)"
                name="rubro"
                value={formData.rubro}
                onChange={handleChange}
              />
            </div>

            {/* --- BLOQUE DE IMAGEN (en lugar de PDF) --- */}
            <label htmlFor="constanciaAfipImgInput" className="profile-pic-label">
              {constanciaAfipImgPreview ? (
                <img
                  src={constanciaAfipImgPreview}
                  alt="Vista previa Constancia"
                  className="profile-pic-preview"
                />
              ) : (
                <>
                  <i className="bi bi-file-earmark-image"></i> {/* <-- ICONO CAMBIADO */}
                  <span>Subir foto de Constancia AFIP</span> {/* <-- TEXTO CAMBIADO */}
                </>
              )}
            </label>
            <input
              id="constanciaAfipImgInput"
              type="file"
              accept="image/*" // <-- ACEPTAR SOLO IMAGEN
              name="constanciaAfipImg" // <-- NOMBRE CAMBIADO
              onChange={handleChange}
              style={{ display: "none" }}
            />
            {/* --- FIN DEL BLOQUE --- */}
          </>
        );
      case 3:
        return (
          <>
            {/* ... (case 3 sin cambios) ... */}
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
      case 4:
        return (
          <>
            {/* ... (case 4 sin cambios) ... */}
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