import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ModalContext } from "../context/ModalContext";
import { apiFetch } from '../services/api';
import TarjetaAuth from "../components/ui/TarjetaAuth";
import Campo from "../components/ui/Campo";
import CampoContrasena from "../components/ui/CampoContrasena";
import CampoArchivo from "../components/ui/CampoArchivo";
import Boton from "../components/ui/Boton";
import Pasos from "../components/ui/Pasos";
import Spinner from "../components/ui/Spinner";
import "../css/paginas/auth.css";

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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RegistrarAdministrador() {
  const { showModal } = useContext(ModalContext);
  const { validarSesion } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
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
        return (
          EMAIL_REGEX.test(formData.email.trim()) &&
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

  const sinCoincidir = formData.password && formData.confirmPassword && formData.password !== formData.confirmPassword;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <>
            <h2 className="ui-auth__paso">Ingresá tus datos personales</h2>
            <Campo etiquetaFlotante etiqueta="Nombre" name="nombre" autoComplete="given-name" value={formData.nombre} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Apellido" name="apellido" autoComplete="family-name" value={formData.apellido} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="DNI" name="dni" type="number" inputMode="numeric" value={formData.dni} onChange={handleChange} />
            <Campo etiquetaFlotante
              etiqueta="Fecha de nacimiento"
              name="fechaNacimiento"
              type="date"
              autoComplete="bday"
              value={formData.fechaNacimiento}
              onChange={handleChange}
              max={new Date().toISOString().split("T")[0]}
            />
            <div className="ui-auth__par">
              <CampoArchivo
                etiqueta="DNI (frente)"
                icono="documento"
                textoAccion="Subir frente"
                name="dniFrente"
                accept="image/*"
                onChange={handleChange}
                vistaPrevia={dniFrentePreview}
                alt="Vista previa del DNI (frente)"
              />
              <CampoArchivo
                etiqueta="DNI (dorso)"
                icono="documento"
                textoAccion="Subir dorso"
                name="dniDorso"
                accept="image/*"
                onChange={handleChange}
                vistaPrevia={dniDorsoPreview}
                alt="Vista previa del DNI (dorso)"
              />
            </div>
          </>
        );
      case 2:
        return (
          <>
            <h2 className="ui-auth__paso">Datos de la organización y el lugar</h2>
            <Campo etiquetaFlotante etiqueta="Nombre de la organización" name="nombreOrganizacion" value={formData.nombreOrganizacion} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="CUIT" name="cuit" value={formData.cuit} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Rubro" name="rubro" as="select" value={formData.rubro} onChange={handleChange} required>
              <option value="" disabled>Seleccioná un rubro...</option>
              {tiposDeRubro.map((rubro) => (
                <option key={rubro} value={rubro}>{rubro}</option>
              ))}
            </Campo>
            <CampoArchivo
              etiqueta="Constancia de AFIP"
              icono="imagen"
              textoAccion="Subir foto de la constancia"
              name="constanciaAfipImg"
              accept="image/*"
              onChange={handleChange}
              vistaPrevia={constanciaAfipImgPreview}
              alt="Vista previa de la constancia de AFIP"
            />

            <h3 className="ui-auth__subtitulo">Verificación del establecimiento principal</h3>
            <Campo etiquetaFlotante etiqueta="Dirección completa del lugar" name="direccionLugar" value={formData.direccionLugar} onChange={handleChange} />
            <CampoArchivo
              etiqueta="Comprobante de domicilio"
              icono="documento"
              textoAccion="Subir comprobante de domicilio"
              nombreArchivo={comprobanteLugarNombre ?? undefined}
              name="comprobanteLugar"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleChange}
              ayuda="Boleta de servicio (luz, agua) o habilitación (PDF, JPG, PNG)."
            />
          </>
        );
      case 3:
        return (
          <>
            <h2 className="ui-auth__paso">Información de contacto</h2>
            <Campo etiquetaFlotante etiqueta="Correo electrónico (empresarial)" name="email" type="email" autoComplete="email" value={formData.email} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Número de celular (empresarial)" name="celular" type="tel" autoComplete="tel" value={formData.celular} onChange={handleChange} />
            <Campo etiquetaFlotante etiqueta="Sitio web (opcional)" name="sitioWeb" value={formData.sitioWeb} onChange={handleChange} />
          </>
        );
      case 4:
        return (
          <>
            <h2 className="ui-auth__paso">Creá tu cuenta de administrador</h2>
            <Campo etiquetaFlotante etiqueta="Nombre de usuario" name="username" autoComplete="username" value={formData.username} onChange={handleChange} />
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
      default:
        return null;
    }
  };

  return (
    <TarjetaAuth
      ancha
      titulo="Registro de administrador"
      subtitulo="Comencemos. Publicá y gestioná tus eventos."
      pie={<Link to="/login">Ya tengo cuenta</Link>}
    >
      <Pasos pasos={["Personal", "Organización", "Contacto", "Cuenta"]} actual={currentStep - 1} />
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
              {cargando ? "Enviando solicitud…" : "Enviar solicitud"}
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

export default RegistrarAdministrador;
