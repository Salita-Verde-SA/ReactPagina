import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate } from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';

import './css/Header/header.css';
import './css/Footer/footer.css';

import PaginaPrincipal from './pages/PaginaPrincipal';
import IniciarSesion from './pages/IniciarSesion';
import Registrarse from './pages/Registrarse';
import Carrito from './pages/Carrito';
import Perfil from './pages/Perfil';    
import Configuraciones from './pages/Configuraciones';
import EditarPerfil from './pages/EditarPerfil';  
import NotificacionesConfig from './pages/NotificacionesConfig';
import IdiomaRegion from './pages/IdiomaRegion';
import EliminarCuenta from './pages/EliminarCuenta';
import EditarFormasPago from './pages/EditarFormasPago';
import HistorialCompras from './pages/HistorialCompras';
import CambiarContrasena from './pages/CambiarContrasena';
import AutenticacionDosFactores from './pages/AutenticacionDosFactores';
import DispositivosConectados from './pages/DispositivosConectados';
import PoliticaPrivacidad from './pages/PoliticaPrivacidad';
import VistaAdminBoliche from './pages/VistaAdminBoliche';
import VistaAdministrador from './pages/VistaAdministrador';
import MiCalendario from './pages/MiCalendario';
import Favoritos from './pages/Favoritos';
import VistaPrevia from './pages/VistaPrevia';
import Notificaciones from './pages/Notificaciones';

const useThemeManager = () => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('isDarkMode');
    return savedTheme ? JSON.parse(savedTheme) : true; // Oscuro por defecto
  });

  useEffect(() => {
    const body = document.body;
    if (isDarkMode) {
      body.classList.remove("claro");
    } else {
      body.classList.add("claro");
    }
    localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode));
  }, [isDarkMode]); 

  const toggleTheme = () => setIsDarkMode(prevMode => !prevMode);

  return { isDarkMode, toggleTheme };
};

// Componente para rutas protegidas
const ProtectedRoute = ({ children }) => {
  const { autenticado, cargando } = useAuth();

  if (cargando) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      Cargando...
    </div>;
  }

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AppLayout = () => {
  const { isDarkMode, toggleTheme } = useThemeManager();
  const { usuario } = useAuth();
  
  return (
    <>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} usuario={usuario} />
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
    </>
  );
};

const AuthLayout = () => {
  const { isDarkMode } = useThemeManager();
  const { autenticado } = useAuth();

  // Si ya está autenticado, redirigir a inicio
  if (autenticado) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<PaginaPrincipal />} />
            <Route path="/carrito" element={<ProtectedRoute><Carrito /></ProtectedRoute>} />
            <Route path="/perfil" element={<ProtectedRoute><Perfil /></ProtectedRoute>} />
            <Route path='/configuracion' element={<ProtectedRoute><Configuraciones /></ProtectedRoute>} />
            <Route path='/editar-perfil' element={<ProtectedRoute><EditarPerfil /></ProtectedRoute>} />
            <Route path='/notificaciones-config' element={<ProtectedRoute><NotificacionesConfig /></ProtectedRoute>} />
            <Route path='/idioma-region' element={<ProtectedRoute><IdiomaRegion /></ProtectedRoute>} />
            <Route path='/eliminar-cuenta' element={<ProtectedRoute><EliminarCuenta /></ProtectedRoute>} />
            <Route path='/editar-formas-pago' element={<ProtectedRoute><EditarFormasPago /></ProtectedRoute>} />
            <Route path='/historial-compras' element={<ProtectedRoute><HistorialCompras /></ProtectedRoute>} />
            <Route path='/cambiar-contrasena' element={<ProtectedRoute><CambiarContrasena /></ProtectedRoute>} />
            <Route path='/autenticacion-dos-factores' element={<ProtectedRoute><AutenticacionDosFactores /></ProtectedRoute>} />
            <Route path='/dispositivos-conectados' element={<ProtectedRoute><DispositivosConectados /></ProtectedRoute>} />
            <Route path='/politica-privacidad' element={<ProtectedRoute><PoliticaPrivacidad /></ProtectedRoute>} />
            <Route path='/vista-admin-boliche' element={<ProtectedRoute><VistaAdminBoliche /></ProtectedRoute>} />
            <Route path='/vista-administrador' element={<ProtectedRoute><VistaAdministrador /></ProtectedRoute>} />
            <Route path="/calendario" element={<ProtectedRoute><MiCalendario /></ProtectedRoute>} />
            <Route path="/favoritos" element={<ProtectedRoute><Favoritos /></ProtectedRoute>} />
            <Route path="/vista-previa" element={<ProtectedRoute><VistaPrevia /></ProtectedRoute>} />
            <Route path="/notificaciones" element={<ProtectedRoute><Notificaciones /></ProtectedRoute>} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="/login" element={<IniciarSesion/>} />
            <Route path="/registro" element={<Registrarse/>} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;