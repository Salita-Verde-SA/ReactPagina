import { useState, useEffect, createContext } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
} from "react-router-dom";

// Importa el nuevo hook y el componente Modal
import { useModal } from "./hooks/useModal";
import Modal from "./components/Modal";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { LocalidadProvider } from './context/LocalidadContext';

import Header from "./components/Header";
import Footer from "./components/Footer";

import "./css/Header/header.css";
import "./css/Footer/footer.css";
import "./css/components/Modal.css";

// Importa tus páginas...
import PaginaPrincipal from "./pages/PaginaPrincipal";
import IniciarSesion from "./pages/IniciarSesion";
import Registrarse from "./pages/Registrarse";
import Carrito from "./pages/Carrito";
import Perfil from "./pages/Perfil";
import Configuraciones from "./pages/Configuraciones";
import EditarPerfil from "./pages/EditarPerfil";
import NotificacionesConfig from "./pages/NotificacionesConfig";
import IdiomaRegion from "./pages/IdiomaRegion";
import EliminarCuenta from "./pages/EliminarCuenta";
import EditarFormasPago from "./pages/EditarFormasPago";
import HistorialCompras from "./pages/HistorialCompras";
import CambiarContrasena from "./pages/CambiarContrasena";
import AutenticacionDosFactores from "./pages/AutenticacionDosFactores";
import DispositivosConectados from "./pages/DispositivosConectados";
import PoliticaPrivacidad from "./pages/PoliticaPrivacidad";
import VistaAdminBoliche from "./pages/VistaAdminBoliche";
import VistaAdministrador from "./pages/VistaAdministrador";
import MiCalendario from "./pages/MiCalendario";
import Favoritos from "./pages/Favoritos";
import VistaPrevia from "./pages/VistaPrevia";
import Notificaciones from "./pages/Notificaciones";
import RegistrarBoliche from "./pages/RegistrarBoliche";
import Localidades from './pages/Localidades';import CrearEventoBoliche from './pages/CrearEventoBoliche';
import PoliticaPrivacidadContenido from "./pages/PoliticaPrivacidadContenido";
import AmigosBusquedaySolicitudes from "./pages/AmigosBusquedaySolicitudes";
import UserProfile from "./pages/UserProfile";


// Crea un contexto para el modal
export const ModalContext = createContext(null);

const useThemeManager = () => {
  const { usuario, autenticado, actualizarTema } = useAuth();
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Si no hay usuario, usar localStorage
    const savedTheme = localStorage.getItem("isDarkMode");
    return savedTheme ? JSON.parse(savedTheme) : true;
  });

  // Sincronizar con el tema del usuario cuando se autentique
  useEffect(() => {
    if (autenticado && usuario?.settings?.temaOscuro !== undefined) {
      setIsDarkMode(usuario.settings.temaOscuro);
    }
  }, [autenticado, usuario]);

  useEffect(() => {
    const body = document.body;
    if (isDarkMode) {
      body.classList.remove("claro");
    } else {
      body.classList.add("claro");
    }
    
    // Solo guardar en localStorage si NO hay usuario autenticado
    if (!autenticado) {
      localStorage.setItem("isDarkMode", JSON.stringify(isDarkMode));
    }
  }, [isDarkMode, autenticado]);

  const toggleTheme = async () => {
    const nuevoTema = !isDarkMode;
    
    if (autenticado && actualizarTema) {
      // Usuario autenticado: guardar en BD
      const exito = await actualizarTema(nuevoTema);
      if (exito) {
        setIsDarkMode(nuevoTema);
      } else {
        console.error('Error al guardar el tema en la base de datos');
      }
    } else {
      // Usuario no autenticado: solo localStorage
      setIsDarkMode(nuevoTema);
    }
  };

  return { isDarkMode, toggleTheme };
};

// Componente para rutas protegidas
const ProtectedRoute = ({ children }) => {
  const { autenticado, cargando } = useAuth();

  if (cargando) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        Cargando...
      </div>
    );
  }

  // Si no está autenticado, redirige al login
  return autenticado ? children : <Navigate to="/login" replace />;
};

const AppLayout = () => {
  const { isDarkMode, toggleTheme } = useThemeManager();
  const { usuario } = useAuth();
  const { modalState, showModal, hideModal } = useModal();

  return (
    <ModalContext.Provider value={{ showModal, hideModal }}>
      <Header
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
        usuario={usuario}
      />
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
      <Modal
        isOpen={modalState.isOpen}
        onClose={hideModal}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
      />
    </ModalContext.Provider>
  );
};

// Layout para autenticación (sin Header principal, pero con Footer y Modal)
const AuthLayout = () => {
  const { isDarkMode } = useThemeManager();
  const { autenticado } = useAuth();
  const { modalState, showModal, hideModal } = useModal();

  // Si ya está autenticado, redirigir a inicio
  if (autenticado) {
    return <Navigate to="/" replace />;
  }

  return (
    <ModalContext.Provider value={{ showModal, hideModal }}>
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
      <Modal
        isOpen={modalState.isOpen}
        onClose={hideModal}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
      />
    </ModalContext.Provider>
  );
};

function App() {
  return (
    <AuthProvider>
      <LocalidadProvider>
        <Router>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<PaginaPrincipal />} />
              <Route
                path="/carrito"
                element={
                  <ProtectedRoute>
                    <Carrito />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/perfil"
                element={
                  <ProtectedRoute>
                    <Perfil />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/configuracion"
                element={
                  <ProtectedRoute>
                    <Configuraciones />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/editar-perfil"
                element={
                  <ProtectedRoute>
                    <EditarPerfil />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/user/:userId"
                element={
                  <ProtectedRoute>
                    <UserProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/politica-privacidad-contenido"
                element={
                  <ProtectedRoute>
                    <PoliticaPrivacidadContenido />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notificaciones-config"
                element={
                  <ProtectedRoute>
                    <NotificacionesConfig />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/idioma-region"
                element={
                  <ProtectedRoute>
                    <IdiomaRegion />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/eliminar-cuenta"
                element={
                  <ProtectedRoute>
                    <EliminarCuenta />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/editar-formas-pago"
                element={
                  <ProtectedRoute>
                    <EditarFormasPago />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/historial-compras"
                element={
                  <ProtectedRoute>
                    <HistorialCompras />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cambiar-contrasena"
                element={
                  <ProtectedRoute>
                    <CambiarContrasena />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/autenticacion-dos-factores"
                element={
                  <ProtectedRoute>
                    <AutenticacionDosFactores />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dispositivos-conectados"
                element={
                  <ProtectedRoute>
                    <DispositivosConectados />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/politica-privacidad"
                element={
                  <ProtectedRoute>
                    <PoliticaPrivacidad />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vista-admin-boliche"
                element={
                  <ProtectedRoute>
                    <VistaAdminBoliche />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vista-administrador"
                element={
                  <ProtectedRoute>
                    <VistaAdministrador />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/calendario"
                element={
                  <ProtectedRoute>
                    <MiCalendario />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/favoritos"
                element={
                  <ProtectedRoute>
                    <Favoritos />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vista-previa"
                element={
                  <ProtectedRoute>
                    <VistaPrevia />
                  </ProtectedRoute>
                }
              />

              <Route 
                path="/amigos" 
                element={
                  <ProtectedRoute>
                    <AmigosBusquedaySolicitudes /> 
                  </ProtectedRoute>
                } 
              />
              
              <Route
                path="/notificaciones"
                element={
                  <ProtectedRoute>
                    <Notificaciones />
                  </ProtectedRoute>
                }
              />
              <Route path="/localidades" element={<Localidades />} />
            </Route>

            <Route element={<AuthLayout />}>
              <Route path="/login" element={<IniciarSesion />} />
              <Route path="/registro" element={<Registrarse />} />
              <Route path="/registro-boliche" element={<RegistrarBoliche />} />
              <Route path="/amigos" element={<AmigosBusquedaySolicitudes />} />
            </Route>
          </Routes>
        </Router>
      </LocalidadProvider>
    </AuthProvider>
  );
}

export default App;