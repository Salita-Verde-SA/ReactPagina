import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LOCALIDADES } from "../context/LocalidadContext";
import { ModalContext } from "../context/ModalContext";
import TarjetaAuth from "../components/ui/TarjetaAuth";
import Campo from "../components/ui/Campo";
import CampoContrasena from "../components/ui/CampoContrasena";
import Boton from "../components/ui/Boton";
import Pasos from "../components/ui/Pasos";
import Spinner from "../components/ui/Spinner";
import Icono from "../components/ui/Icono";
import "../css/paginas/auth.css";
// Al reactivar la subida de foto (bloque comentado abajo): import { apiFetch } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Registrarse() {
  const { showModal } = useContext(ModalContext); 
  const [currentStep, setCurrentStep] = useState(1); 
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    fechaNacimiento: "", 
    email: "",
    celular: "",
    dni: "",
    localidad: "CAPITAL",
    password: "",
    confirmPassword: "",
    username: "",
  });
  const [cargando, setCargando] = useState(false);
  const totalSteps = 4;

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const nextStep = () => {
    // ... (Lógica de nextStep sin cambios)
    if (currentStep === 3 && formData.password !== formData.confirmPassword) {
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
        // Si hay foto de perfil, subirla DESPUÉS del registro exitoso - DESACTIVADO
        /*
        if (formData.profilePic && usuarioId) {
          try {
            const formDataImagen = new FormData();
            formDataImagen.append('archivo', formData.profilePic);
            
            console.log('Subiendo foto de perfil para usuario:', usuarioId);
            
            const uploadResponse = await apiFetch(
              `/usuarios/${usuarioId}/foto-perfil`, 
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
          "¡Registro exitoso!",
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
        return (
          EMAIL_REGEX.test(formData.email.trim()) &&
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

  const sinCoincidir = formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword;

  // --- Renderizado Condicional de Pasos ---
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <h2 className="ui-auth__paso">Ingresá tus datos personales</h2>
            <Campo etiquetaFlotante etiqueta="Nombre" name="nombre" autoComplete="given-name" value={formData.nombre} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Apellido" name="apellido" autoComplete="family-name" value={formData.apellido} onChange={handleChange} />
            <Campo etiquetaFlotante
              etiqueta="Fecha de nacimiento"
              name="fechaNacimiento"
              type="date"
              autoComplete="bday"
              value={formData.fechaNacimiento}
              onChange={handleChange}
              max={new Date().toISOString().split("T")[0]}
            />
          </>
        );
      case 2:
        return (
          <>
            <h2 className="ui-auth__paso">Información de contacto</h2>
            <Campo etiquetaFlotante etiqueta="Correo electrónico" name="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Número de celular" name="celular" type="tel" autoComplete="tel" value={formData.celular} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="DNI" name="dni" type="number" inputMode="numeric" value={formData.dni} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Localidad" name="localidad" as="select" value={formData.localidad} onChange={handleChange}>
              {LOCALIDADES.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.nombre}
                </option>
              ))}
            </Campo>
          </>
        );
      case 3:
        return (
          <>
            <h2 className="ui-auth__paso">Agregá una contraseña</h2>
            <CampoContrasena etiquetaFlotante
              etiqueta="Contraseña"
              name="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={formData.password}
              onChange={handleChange}
            />
            <CampoContrasena etiquetaFlotante
              etiqueta="Confirmá tu contraseña"
              name="confirmPassword"
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={handleChange}
              error={sinCoincidir ? "Las contraseñas no coinciden." : undefined}
            />
          </>
        );
      case 4:
        return (
          <>
            <h2 className="ui-auth__paso">Configurá tu perfil</h2>
            <Campo etiquetaFlotante etiqueta="Nombre de usuario" name="username" autoComplete="username" value={formData.username} onChange={handleChange} />
            <p className="ui-auth__nota">
              <Icono nombre="info" /> Vas a poder añadir tu foto de perfil más tarde desde la sección Perfil.
            </p>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <TarjetaAuth
      titulo="Crear cuenta"
      subtitulo="Comencemos. Solo te toma unos minutos."
      pie={<Link to="/login">Ya tengo cuenta</Link>}
    >
      <Pasos pasos={["Datos", "Contacto", "Clave", "Perfil"]} actual={currentStep - 1} />
      <form className="ui-auth__formulario" onSubmit={handleSubmit} noValidate>
        {renderStepContent()}

        <div className="ui-auth__acciones">
          {currentStep < totalSteps ? (
            <Boton variante="primario" onClick={nextStep} disabled={!isStepValid()}>
              Siguiente
            </Boton>
          ) : (
            <Boton variante="primario" type="submit" disabled={!isStepValid() || cargando} aria-busy={cargando || undefined}>
              {cargando && <Spinner decorativo tamanio="sm" />}
              {cargando ? "Creando cuenta…" : "Crear cuenta"}
            </Boton>
          )}
          {currentStep > 1 && (
            <Boton variante="secundario" onClick={prevStep}>
              Anterior
            </Boton>
          )}
        </div>
      </form>
    </TarjetaAuth>
  );
}

export default Registrarse;
