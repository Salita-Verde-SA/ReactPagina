import { useState, useContext } from "react"; 
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LOCALIDADES } from "../context/LocalidadContext"; // Importar las localidades
// import ProfilePicModal from '../components/ProfilePicModal.jsx'; // Importar el modal - DESACTIVADO
import "../css/Login-and-Register/Registrarse.css";
import { ModalContext } from "../App"; 

function Registrarse() {
  const { showModal } = useContext(ModalContext); 
  const [currentStep, setCurrentStep] = useState(1); 
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    fechaNacimiento: "", 
    email: "",
    celular: "",
    dni: "", // DNI añadido de acuerdo a la nueva descripción
    localidad: "CAPITAL", // Agregar localidad con valor por defecto
    password: "",
    confirmPassword: "",
    username: "",
    // profilePic: null, // Para la foto de perfil - DESACTIVADO
  });
  // const [profilePicPreview, setProfilePicPreview] = useState(null); // Para previsualizar la foto - DESACTIVADO
  const [error, setError] = useState(""); // Estado para mensajes de error
  const [cargando, setCargando] = useState(false); // Estado para controlar el loading
  const totalSteps = 4; // Número total de pasos

  // Estados para el modal de foto de perfil - DESACTIVADO
  // const [isModalOpen, setIsModalOpen] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  // Manejadores para el modal de foto de perfil - DESACTIVADO
  /*
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  const handleSelectPic = (selectedFile) => {
    // selectedFile es un File object (JPG) que viene del modal
    setFormData((prevData) => ({
      ...prevData,
      profilePic: selectedFile,
    }));

    // Crear previsualización
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfilePicPreview(reader.result);
    };
    reader.readAsDataURL(selectedFile);

    handleCloseModal();
  };
  */

  const nextStep = () => {
    // ... (Lógica de nextStep sin cambios)
    if (currentStep === 3 && formData.password !== formData.confirmPassword) {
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
    // ... (Lógica de prevStep sin cambios)
    if (currentStep > 1) {
      setCurrentStep((prevStep) => prevStep - 1); 
    }
  };

  const handleSubmit = async (event) => {
    // ... (Lógica de handleSubmit sin cambios)
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      showModal(
        "Contraseñas no Coinciden",
        "Las contraseñas ingresadas no coinciden.",
        "error",
      );
      return;
    }

    setCargando(true);

    const datosRegistro = {
      dni: formData.dni || "00000000",
      nombre: formData.nombre,
      apellido: formData.apellido,
      email: formData.email,
      username: formData.username,
      password: formData.password,
      localidad: formData.localidad, // Usar la localidad seleccionada
    };

    try {
      const resultado = await register(datosRegistro);

      if (resultado.exito && resultado.usuario) {
        const usuarioId = resultado.usuario.id;
        console.log('Usuario registrado con ID:', usuarioId);

        // Si hay foto de perfil, subirla DESPUÉS del registro exitoso - DESACTIVADO
        /*
        if (formData.profilePic && usuarioId) {
          try {
            const formDataImagen = new FormData();
            formDataImagen.append('archivo', formData.profilePic);
            
            console.log('Subiendo foto de perfil para usuario:', usuarioId);
            
            const uploadResponse = await fetch(
              `http://localhost:8090/api/usuarios/${usuarioId}/foto-perfil`, 
              {
                method: 'POST',
                body: formDataImagen,
                credentials: 'include'
              }
            );

            if (!uploadResponse.ok) {
              const errorText = await uploadResponse.text();
              console.error('Error al subir foto de perfil:', errorText);
            } else {
              console.log('Foto de perfil subida exitosamente');
            }
          } catch (error) {
            console.error('Error al subir foto de perfil:', error);
          }
        }
        */
        
        showModal(
          "¡Registro Exitoso!",
          "Tu cuenta ha sido creada. Iniciando sesión...",
          "success",
          () => navigate("/")
        );
      } else {
        showModal("Error", "Error de registro\n" + (resultado.mensaje || "Error desconocido"), "error");
      }
    } catch (error) {
      showModal("Error", "Error de registro\n" + error.message, "error");
    }

    setCargando(false);
  };

  const isStepValid = () => {
    // ... (Lógica de isStepValid sin cambios)
    switch (currentStep) {
      case 1:
        return (
          formData.nombre.trim() !== "" &&
          formData.apellido.trim() !== "" &&
          formData.fechaNacimiento.trim() !== ""
        );
      case 2:
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return (
          emailRegex.test(formData.email.trim()) &&
          formData.celular.trim() !== "" &&
          formData.localidad.trim() !== "" // Validar que se haya seleccionado una localidad
        );
      case 3:
        return (
          formData.password.trim().length >= 8 &&
          formData.confirmPassword.trim() !== ""
        );
      case 4:
        return formData.username.trim() !== ""; 
      default:
        return false;
    }
  };

  // --- Renderizado Condicional de Pasos ---
  const renderStepContent = () => {
    // ... (Lógica de renderStepContent sin cambios, sigue usando input-wrapper)
    switch (currentStep) {
      case 1:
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
               <i className="bi bi-calendar-event input-icon"></i>
              <input
                className="input fecha-nacimiento"
                type="text" 
                onFocus={(e) => (e.target.type = "date")} 
                onBlur={(e) => {if(!e.target.value) e.target.type = "text";}} 
                placeholder="Fecha de Nacimiento"
                name="fechaNacimiento"
                value={formData.fechaNacimiento}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
              />
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h2>Informacion de contacto</h2>
            <div className="input-wrapper">
              <i className="bi bi-envelope input-icon"></i>
              <input
                className="input input-email"
                type="email"
                placeholder="Correo electrónico"
                name="email"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="input-wrapper">
              <i className="bi bi-phone input-icon"></i>
              <input
                className="input numero-de-celular"
                type="tel"
                placeholder="Número de celular"
                name="celular"
                value={formData.celular}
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
          </>
        );
      case 3:
        return (
          <>
            <h2>Agrega una contraseña</h2>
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
                className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} password-toggle-icon`}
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
                className={`bi ${showConfirmPassword ? 'bi-eye-slash' : 'bi-eye'} password-toggle-icon`}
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
      case 4:
        return (
          <>
            <h2>Configura tu Perfil</h2>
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
            <p className="profile-pic-info">
              <i className="bi bi-info-circle"></i> Podrás añadir tu foto de perfil más tarde desde la sección de Perfil.
            </p>
            {/* Foto de perfil - DESACTIVADO */}
            {/* <label htmlFor="profilePicInput" className="profile-pic-label">
              {profilePicPreview ? (
                <img
                  src={profilePicPreview}
                  alt="Vista previa"
                  className="profile-pic-preview"
                />
              ) : (
                <>
                  <i className="bi bi-camera"></i>
                  <span>Subir foto de perfil</span>
                </>
              )}
            </label>
            <input
              id="profilePicInput"
              className="input profile-pic-input"
              type="file"
              accept="image/*" 
              name="profilePic"
              onChange={handleChange}
              style={{ display: "none" }} 
            /> 
            */}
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
          <div className="inicio-cuenta-header">
            <Link to="/">
              {" "}
              <img
                className="logo-inicio-header"
                src="/img/paletaenverde.png"
                alt="Logo paleta"
              />{" "}
            </Link>
            <Link to="/login">
              {" "}
              <button className="login-btn white-btn">
                Iniciar sesión
              </button>{" "}
            </Link>
            <Link to="/registro">
              {" "}
              <button className="register-btn dark-btn">
                Registrarse
              </button>{" "}
            </Link>
          </div>
        </header>

        <div className="inicio inicio-multistep">
          {" "}
          <img
            className="logo-inicio"
            src="/img/paletaenverde.png"
            alt="Logo paleta"
          />
          
          {/* --- CAMBIO AQUÍ: H1 REEMPLAZADO --- */}
          <div className="form-title">
            <h2>Crear Cuenta</h2>
            <p><span>Comencemos.</span> Solo te tomará unos minutos.</p>
          </div>
          {/* --- FIN CAMBIO --- */}

          <div className="progress-bar">
            {[...Array(totalSteps)].map((_, index) => (
              <div
                key={index}
                className={`progress-step ${index + 1 <= currentStep ? "active" : ""}`}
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
                  {cargando ? "Creando cuenta..." : "Crear cuenta"}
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

      {/* Modal de foto de perfil - DESACTIVADO */}
      {/*
      <ProfilePicModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSelect={handleSelectPic}
        predefinedPics={predefinedPics}
      />
      */}
    </>
  );
}

export default Registrarse;