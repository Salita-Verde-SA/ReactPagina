import { useState, useContext } from "react"; // Import useContext
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LOCALIDADES } from "../context/LocalidadContext"; // Importar las localidades
// import ProfilePicModal from '../components/ProfilePicModal.jsx'; // Importar el modal - DESACTIVADO
import "../css/Login-and-Register/Registrarse.css";
// import "../css/ProfileUser/ProfilePicModal.css"; // CSS del modal - DESACTIVADO
import { ModalContext } from "../App"; // Importa el contexto

// Datos para las fotos predefinidas del modal - DESACTIVADO
/* 
const predefinedPics = [
  { id: 'p1', url: '/img/Avatars/Avatar 1.jpg', alt: 'Avatar 1' },
  { id: 'p2', url: '/img/Avatars/Avatar 2.jpg', alt: 'Avatar 2' },
  { id: 'p3', url: '/img/Avatars/Avatar 3.jpg', alt: 'Avatar 3' },
  { id: 'p4', url: '/img/Avatars/Avatar 4.jpg', alt: 'Avatar 4' },
  { id: 'p5', url: '/img/Avatars/Avatar 5.jpg', alt: 'Avatar 5' },
  { id: 'p6', url: '/img/Avatars/Avatar 6.jpg', alt: 'Avatar 6' },
  { id: 'p7', url: '/img/Avatars/Avatar 7.jpg', alt: 'Avatar 7' },
  { id: 'p8', url: '/img/Avatars/Avatar 8.jpg', alt: 'Avatar 8' },
  { id: 'p9', url: '/img/Avatars/Avatar 9.jpg', alt: 'Avatar 9' },
  { id: 'p10', url: '/img/Avatars/Avatar 10.jpg', alt: 'Avatar 10' },
  { id: 'p11', url: '/img/Avatars/Avatar 11.jpg', alt: 'Avatar 11' },
  { id: 'p12', url: '/img/Avatars/Avatar 12.jpg', alt: 'Avatar 12' },
];
*/

function Registrarse() {
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto
  const [currentStep, setCurrentStep] = useState(1); // Estado para el paso actual
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    fechaNacimiento: "", // Nuevo campo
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
    // Validación de contraseñas al pasar del paso 3 al 4
    if (currentStep === 3 && formData.password !== formData.confirmPassword) {
      showModal(
        "Contraseñas no Coinciden",
        "Las contraseñas ingresadas no coinciden.",
        "error",
      );
      return; // No avanzar si no coinciden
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
    setError("");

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
      // Primero registrar el usuario
      const resultado = await register(datosRegistro);

      if (resultado.exito && resultado.usuario) {
        // IMPORTANTE: Usar el ID del usuario que devuelve el registro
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

  // --- Validación simple para habilitar el botón "Siguiente" ---
  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return (
          formData.nombre.trim() !== "" &&
          formData.apellido.trim() !== "" &&
          formData.fechaNacimiento.trim() !== ""
        );
      case 2:
        // Añadir validación de formato de email si quieres
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return (
          emailRegex.test(formData.email.trim()) &&
          formData.celular.trim() !== "" &&
          formData.localidad.trim() !== "" // Validar que se haya seleccionado una localidad
        );
      case 3:
        // Validar longitud y que ambos campos estén llenos (la coincidencia se valida en nextStep/handleSubmit)
        return (
          formData.password.trim().length >= 8 &&
          formData.confirmPassword.trim() !== ""
        );
      case 4:
        return formData.username.trim() !== ""; // La foto de perfil podría ser opcional
      default:
        return false;
    }
  };

  // --- Renderizado Condicional de Pasos ---
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <h2>Ingresa tus datos personales</h2>
            <input
              className="input nombre"
              type="text"
              placeholder="Nombre"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
            />
            <input
              className="input apellido"
              type="text"
              placeholder="Apellido"
              name="apellido"
              value={formData.apellido}
              onChange={handleChange}
            />
            <input
              className="input fecha-nacimiento"
              type="date"
              placeholder="Fecha de Nacimiento"
              name="fechaNacimiento"
              value={formData.fechaNacimiento}
              onChange={handleChange}
              max={new Date().toISOString().split("T")[0]}
            />{" "}
            {/* Evita fechas futuras */}
          </>
        );
      case 2:
        return (
          <>
            <h2>Información de contacto y ubicación</h2>
            <input
              className="input input-email"
              type="email"
              placeholder="Correo electrónico"
              name="email"
              value={formData.email}
              onChange={handleChange}
            />
            <input
              className="input numero-de-celular"
              type="tel"
              placeholder="Número de celular"
              name="celular"
              value={formData.celular}
              onChange={handleChange}
            />
            <input
              className="input dni"
              type="number"
              placeholder="DNI"
              name="dni"
              value={formData.dni}
              onChange={handleChange}
            />
            <select
              className="input localidad-select"
              name="localidad"
              value={formData.localidad}
              onChange={handleChange}
            >
              <option value="">Selecciona tu localidad...</option>
              {LOCALIDADES.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.nombre} ({loc.alias})
                </option>
              ))}
            </select>
          </>
        );
      case 3:
        return (
          <>
            <h2>Agrega una contraseña</h2>
            <input
              className="input input-contraseña"
              type="password"
              placeholder="Contraseña (mín. 8 caracteres)"
              name="password"
              value={formData.password}
              onChange={handleChange}
            />
            <input
              className="input input-contraseña-confirm"
              type="password"
              placeholder="Confirma tu Contraseña"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
            />
            {/* Opcional: Mostrar error si no coinciden */}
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
            <input
              className="input nombre-de-usuario"
              type="text"
              placeholder="Nombre de usuario"
              name="username"
              value={formData.username}
              onChange={handleChange}
            />
            
            {/* Sección de foto de perfil - DESACTIVADA */}
            {/*
            <div className="profile-pic-section">
              <button 
                type="button"
                className="profile-pic-button"
                onClick={handleOpenModal}
              >
                {profilePicPreview ? (
                  <img
                    src={profilePicPreview}
                    alt="Vista previa"
                    className="profile-pic-preview-round"
                  />
                ) : (
                  <div className="profile-pic-placeholder">
                    <i className="bi bi-person-circle"></i>
                    <span>Seleccionar foto de perfil</span>
                  </div>
                )}
              </button>
              {profilePicPreview && (
                <button 
                  type="button"
                  className="change-pic-btn"
                  onClick={handleOpenModal}
                >
                  Cambiar foto
                </button>
              )}
            </div>
            */}
            
            <p style={{ color: 'var(--color-secondary-text, #aaa)', fontSize: '0.85rem', textAlign: 'center', marginTop: '15px' }}>
              Podrás cambiar tu foto de perfil después del registro...
            </p>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className="fondo">
        {/* Mantenemos el header simple de login/registro */}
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
          {/* Cambiamos el <h1> por uno dinámico o lo quitamos */}
          <h1>Registrarse</h1>
          {/* Barra de Progreso */}
          <div className="progress-bar">
            {/* Creamos spans para cada paso */}
            {[...Array(totalSteps)].map((_, index) => (
              <div
                key={index}
                className={`progress-step ${index + 1 <= currentStep ? "active" : ""}`}
              >
                {index + 1} {/* Número del paso */}
              </div>
            ))}
            {/* Línea de progreso */}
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
            {error && (
              <div
                style={{
                  color: "red",
                  marginBottom: "10px",
                  textAlign: "center",
                }}
              >
                {error}
              </div>
            )}

            {/* Contenido del paso actual */}
            <div className="step-content">{renderStepContent()}</div>

            {/* Botones de Navegación */}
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
                // Último paso: Botón de Crear Cuenta (Submit)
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
