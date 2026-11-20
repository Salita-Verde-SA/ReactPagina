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
import { esAdmin } from "./utils/roles";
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

import Localidades from './pages/Localidades';
import CrearEventoBoliche from './pages/CrearEventoBoliche';
import PoliticaPrivacidadContenido from "./pages/PoliticaPrivacidadContenido";
import AmigosBusquedaySolicitudes from "./pages/AmigosBusquedaySolicitudes";
import UserProfile from "./pages/UserProfile"; 
import QuienesSomos from "./pages/QuienesSomos";
import PoliticadeServicio from "./pages/PoliticadeServicio";
import PoliticaDevolucion from "./pages/PoliticaDevolucion";
import RecuperarContrasena from "./pages/RecuperarContrasena";
import RegistrarAdministrador from "./pages/RegistrarAdministrador"; 
import NotFound from "./pages/NotFound";
import IniciarSesionGerente from "./pages/IniciarSesionGerente";
import UserConnections from "./pages/UserConnections";
import IniciarSesionAdmin from "./pages/IniciarSesionAdmin";


// Crea un contexto para el modal
export const ModalContext = createContext(null);

// --- useThemeManager (sin cambios) ---
const useThemeManager = () => {
  const { usuario, autenticado, actualizarTema } = useAuth();

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("isDarkMode");
    return savedTheme ? JSON.parse(savedTheme) : true;
  });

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
    if (!autenticado) {
      localStorage.setItem("isDarkMode", JSON.stringify(isDarkMode));
    }
  }, [isDarkMode, autenticado]);

  const toggleTheme = async () => {
    const nuevoTema = !isDarkMode;
    if (autenticado && actualizarTema) {
      const exito = await actualizarTema(nuevoTema);
      if (exito) {
        setIsDarkMode(nuevoTema);
      } else {
        console.error('Error al guardar el tema en la base de datos');
      }
    } else {
      setIsDarkMode(nuevoTema);
    }
  };

  return { isDarkMode, toggleTheme };
};

// --- ProtectedRoute (sin cambios) ---
const ProtectedRoute = ({ children }) => {
  const { autenticado, cargando } = useAuth();

  if (cargando) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        Cargando...
      </div>
    );
  }
  return autenticado ? children : <Navigate to="/login" replace />;
};

// Nuevo componente de protección para administradores
export const AdminRoute = ({ children }) => {
  const { usuario, autenticado, cargando } = useAuth();

  if (cargando) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        Cargando...
      </div>
    );
  }

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  if (!esAdmin(usuario)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// --- AppLayout (MODIFICADO) ---
const AppLayout = () => {
  const { isDarkMode, toggleTheme } = useThemeManager();
  const { usuario } = useAuth();
  const { modalState, showModal, hideModal } = useModal(); // modalState CONTIENE onConfirm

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
        onConfirm={modalState.onConfirm} // <-- ¡¡¡ESTA LÍNEA ES LA CORRECCIÓN!!!
      />
    </ModalContext.Provider>
  );
};

// --- AuthLayout (MODIFICADO) ---
const AuthLayout = () => {
  const { isDarkMode } = useThemeManager();
  const { autenticado } = useAuth();
  const { modalState, showModal, hideModal } = useModal(); // modalState CONTIENE onConfirm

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
        onConfirm={modalState.onConfirm} // <-- ¡¡¡ESTA LÍNEA ES LA CORRECCIÓN!!!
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
              <Route path="/localidades" element={<Localidades />} />

              <Route path="/carrito" element={<Carrito />} />
              <Route path="/perfil" element={<Perfil />} /> 
              <Route path="/perfil/:username" element={<UserProfile />} />
              <Route path="/perfil/:username/:tab" element={<UserConnections />} />
              
              <Route path="/configuracion" element={<Configuraciones />} />
              <Route path="/editar-perfil" element={<EditarPerfil />} />
              <Route path="/politica-privacidad-contenido" element={<PoliticaPrivacidadContenido />} />
              <Route path="/notificaciones-config" element={<NotificacionesConfig />} />
              <Route path="/idioma-region" element={<IdiomaRegion />} />
              <Route path="/eliminar-cuenta" element={<EliminarCuenta />} />
              <Route path="/editar-formas-pago" element={<EditarFormasPago />} />
              <Route path="/historial-compras" element={<HistorialCompras />} />
              <Route path="/cambiar-contrasena" element={<CambiarContrasena />} />
              <Route path="/autenticacion-dos-factores" element={<AutenticacionDosFactores />} />
              <Route path="/dispositivos-conectados" element={<DispositivosConectados />} />
              <Route path="/politica-privacidad" element={<PoliticaPrivacidad />} />
              <Route path="/politica-de-servicio" element={<PoliticadeServicio />} />
              <Route path="/politica-de-devolucion" element={<PoliticaDevolucion />} />
              <Route path="/quienes-somos" element={<QuienesSomos />} />
              <Route path="/vista-admin-boliche" element={<VistaAdminBoliche />} />
              <Route path="/vista-administrador" element={
                <AdminRoute>
                  <VistaAdministrador />
                </AdminRoute>
              } />
              <Route path="/calendario" element={<MiCalendario />} />
              <Route path="/favoritos" element={<Favoritos />} />
              <Route path="/vista-previa" element={<VistaPrevia />} />
              <Route path="/vista-previa/:eventoId" element={<VistaPrevia />} />
              <Route path="/amigos" element={<AmigosBusquedaySolicitudes />} />
              <Route path="/conexiones" element={<AmigosBusquedaySolicitudes />} />
              <Route path="/conexiones/busqueda" element={<AmigosBusquedaySolicitudes />} />
              <Route path="/conexiones/seguidores" element={<AmigosBusquedaySolicitudes />} />
              <Route path="/conexiones/seguidos" element={<AmigosBusquedaySolicitudes />} />
              <Route path="/notificaciones" element={<Notificaciones />} />
              <Route path="/crear-evento-boliche" element={<CrearEventoBoliche />} />
              <Route path="/editar-evento/:eventoId" element={<CrearEventoBoliche />} />
              
              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<NotFound />} />
            
            </Route>


            <Route element={<AuthLayout />}>
              <Route path="/login" element={<IniciarSesion />} />
              <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
              <Route path="/registro" element={<Registrarse />} />
              <Route path="/registro-administrador" element={<RegistrarAdministrador />} />
              <Route path="/login-admin" element={<IniciarSesionAdmin />} />
              {/* Esta ruta de /crear-evento-boliche en AuthLayout es sospechosa, pero la dejo por si es intencional */}
              <Route path="/crear-evento-boliche" element={<CrearEventoBoliche />} /> 
              
              {/*<Route path="/sesion-gerentes" element={<IniciarSesionGerente />} /> */}
              
            </Route>
            
          </Routes>
        </Router>
      </LocalidadProvider>
    </AuthProvider>
  );
}

export default App;