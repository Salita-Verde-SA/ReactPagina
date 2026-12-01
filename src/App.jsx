import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { rutaRedireccionSegura } from "./utils/redireccion";

// Importa el nuevo hook y el componente Modal
import { ModalProvider } from "./context/ModalContext";
import { ToastProvider } from "./components/feedback/Toast";
import AvisoSesionVencida from "./components/feedback/AvisoSesionVencida";
import { ConfirmarProvider } from "./components/feedback/Confirmar";
import ProtectedRoute from "./components/rutas/ProtectedRoute";
import GerenteRoute from "./components/rutas/GerenteRoute";
import AdminRoute from "./components/rutas/AdminRoute";

import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./hooks/useAuth";
import { LocalidadProvider } from './context/LocalidadContext';
import ScrollArriba from './components/rutas/ScrollArriba';

import Marco from "./components/shell/Marco";
import MarcoAutenticacion from "./components/shell/MarcoAutenticacion";


 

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
import Mensajes from "./pages/Mensajes";
import DetalleEvento from "./pages/DetalleEvento";
import Busqueda from "./pages/Busqueda";
import PaginaLugar from "./pages/PaginaLugar";
import Notificaciones from "./pages/Notificaciones";

import Localidades from './pages/Localidades';
import AsistenteEvento from './pages/AsistenteEvento';
import EditarLugar from './pages/EditarLugar';
import PoliticaPrivacidadContenido from "./pages/PoliticaPrivacidadContenido";
import AmigosBusquedaySolicitudes from "./pages/AmigosBusquedaySolicitudes";
import Solicitudes from "./pages/Solicitudes";
import Privacidad from "./pages/Privacidad";
import Personalizacion from "./pages/Personalizacion";
import SincronizarSenales from "./components/personalizacion/SincronizarSenales";
import Gustos from "./pages/Gustos";
import ElegirPersonas from "./pages/ElegirPersonas";
import UserProfile from "./pages/UserProfile"; 
import QuienesSomos from "./pages/QuienesSomos";
import PoliticadeServicio from "./pages/PoliticadeServicio";
import PoliticaDevolucion from "./pages/PoliticaDevolucion";
import RecuperarContrasena from "./pages/RecuperarContrasena";
import RegistrarAdministrador from "./pages/RegistrarAdministrador"; 
import NotFound from "./pages/NotFound";
import Prohibido from "./pages/Prohibido";
import DevUi from "./pages/DevUi";
import UserConnections from "./pages/UserConnections";
import IniciarSesionAdmin from "./pages/IniciarSesionAdmin";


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

// Redirige /vista-previa/:eventoId a la ruta canónica /evento/:eventoId
const RedirigirAEvento = () => {
  const { eventoId } = useParams();
  return <Navigate to={`/evento/${encodeURIComponent(eventoId)}`} replace />;
};

const AppLayout = () => {
  const { isDarkMode, toggleTheme } = useThemeManager();

  return (
    <ModalProvider>
      <Marco isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
    </ModalProvider>
  );
};

// Páginas sin header (login, registro, creación de evento): si ya hay sesión se respeta ?redirect=
const AuthLayout = () => {
  useThemeManager();
  const { autenticado } = useAuth();
  const [searchParams] = useSearchParams();

  if (autenticado) {
    return <Navigate to={rutaRedireccionSegura(searchParams.get("redirect"))} replace />;
  }

  return (
    <ModalProvider>
      <MarcoAutenticacion />
    </ModalProvider>
  );
};

function App() {
  return (
    <AuthProvider>
      <LocalidadProvider>
        <ToastProvider>
        <ConfirmarProvider>
        <Router>
          <ScrollArriba />
          <AvisoSesionVencida />
          <SincronizarSenales />
          <Routes>

            <Route element={<AppLayout />}>
              {/* Públicas */}
              <Route path="/" element={<PaginaPrincipal />} />
              <Route path="/buscar" element={<Busqueda />} />
              <Route path="/evento/:id" element={<DetalleEvento />} />
              <Route path="/lugar/:id" element={<PaginaLugar />} />
              <Route path="/localidades" element={<Localidades />} />
              <Route path="/perfil/:username" element={<UserProfile />} />
              <Route path="/politica-privacidad-contenido" element={<PoliticaPrivacidadContenido />} />
              <Route path="/politica-privacidad" element={<PoliticaPrivacidad />} />
              <Route path="/politica-de-servicio" element={<PoliticadeServicio />} />
              <Route path="/politica-de-devolucion" element={<PoliticaDevolucion />} />
              <Route path="/quienes-somos" element={<QuienesSomos />} />
              <Route path="/vista-previa/:eventoId" element={<RedirigirAEvento />} />
              <Route path="/vista-previa" element={<Navigate to="/" replace />} />

              {/* Requieren sesión */}
              <Route path="/carrito" element={<ProtectedRoute><Carrito /></ProtectedRoute>} />
              <Route path="/perfil" element={<ProtectedRoute><Perfil /></ProtectedRoute>} />
              <Route path="/perfil/:username/:tab" element={<ProtectedRoute><UserConnections /></ProtectedRoute>} />
              <Route path="/configuracion" element={<ProtectedRoute><Configuraciones /></ProtectedRoute>} />
              <Route path="/gustos" element={<ProtectedRoute><Gustos /></ProtectedRoute>} />
              <Route path="/gustos/bienvenida" element={<ProtectedRoute><Gustos onboarding /></ProtectedRoute>} />
              <Route path="/configuracion/privacidad" element={<ProtectedRoute><Privacidad /></ProtectedRoute>} />
              <Route path="/configuracion/personalizacion" element={<ProtectedRoute><Personalizacion /></ProtectedRoute>} />
              <Route path="/configuracion/privacidad/personas" element={<ProtectedRoute><ElegirPersonas /></ProtectedRoute>} />
              <Route path="/editar-perfil" element={<ProtectedRoute><EditarPerfil /></ProtectedRoute>} />
              <Route path="/notificaciones-config" element={<ProtectedRoute><NotificacionesConfig /></ProtectedRoute>} />
              <Route path="/idioma-region" element={<ProtectedRoute><IdiomaRegion /></ProtectedRoute>} />
              <Route path="/eliminar-cuenta" element={<ProtectedRoute><EliminarCuenta /></ProtectedRoute>} />
              <Route path="/editar-formas-pago" element={<ProtectedRoute><EditarFormasPago /></ProtectedRoute>} />
              <Route path="/historial-compras" element={<ProtectedRoute><HistorialCompras /></ProtectedRoute>} />
              <Route path="/cambiar-contrasena" element={<ProtectedRoute><CambiarContrasena /></ProtectedRoute>} />
              <Route path="/autenticacion-dos-factores" element={<ProtectedRoute><AutenticacionDosFactores /></ProtectedRoute>} />
              <Route path="/dispositivos-conectados" element={<ProtectedRoute><DispositivosConectados /></ProtectedRoute>} />
              <Route path="/calendario" element={<ProtectedRoute><MiCalendario /></ProtectedRoute>} />
              <Route path="/mensajes" element={<ProtectedRoute><Mensajes /></ProtectedRoute>} />
              <Route path="/mensajes/:id" element={<ProtectedRoute><Mensajes /></ProtectedRoute>} />
              <Route path="/favoritos" element={<ProtectedRoute><Favoritos /></ProtectedRoute>} />
              <Route path="/amigos" element={<ProtectedRoute><AmigosBusquedaySolicitudes /></ProtectedRoute>} />
              <Route path="/conexiones" element={<ProtectedRoute><AmigosBusquedaySolicitudes /></ProtectedRoute>} />
              <Route path="/conexiones/busqueda" element={<ProtectedRoute><AmigosBusquedaySolicitudes /></ProtectedRoute>} />
              <Route path="/conexiones/seguidores" element={<ProtectedRoute><AmigosBusquedaySolicitudes /></ProtectedRoute>} />
              <Route path="/conexiones/seguidos" element={<ProtectedRoute><AmigosBusquedaySolicitudes /></ProtectedRoute>} />
              <Route path="/solicitudes" element={<ProtectedRoute><Solicitudes /></ProtectedRoute>} />
              <Route path="/notificaciones" element={<ProtectedRoute><Notificaciones /></ProtectedRoute>} />

              {/* Gerente */}
              <Route path="/vista-admin-boliche" element={<GerenteRoute><VistaAdminBoliche /></GerenteRoute>} />
              <Route path="/crear-evento" element={<GerenteRoute><AsistenteEvento /></GerenteRoute>} />
              <Route path="/crear-evento-boliche" element={<Navigate to="/crear-evento" replace />} />
              <Route path="/gerente/lugares/:id" element={<GerenteRoute><EditarLugar /></GerenteRoute>} />
              <Route path="/editar-evento/:eventoId" element={<GerenteRoute><AsistenteEvento /></GerenteRoute>} />

              {/* Administrador de la plataforma */}
              <Route path="/vista-administrador" element={<AdminRoute><VistaAdministrador /></AdminRoute>} />

              {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUi />} />}

              <Route path="/403" element={<Prohibido />} />
              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<NotFound />} />

            </Route>


            <Route element={<AuthLayout />}>
              <Route path="/login" element={<IniciarSesion />} />
              <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
              <Route path="/registro" element={<Registrarse />} />
              <Route path="/registro-administrador" element={<RegistrarAdministrador />} />
              <Route path="/login-admin" element={<IniciarSesionAdmin />} />
            </Route>

          </Routes>
        </Router>
        </ConfirmarProvider>
        </ToastProvider>
      </LocalidadProvider>
    </AuthProvider>
  );
}

export default App;