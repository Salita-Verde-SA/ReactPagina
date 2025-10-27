import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';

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

const AppLayout = () => {
  const { isDarkMode, toggleTheme } = useThemeManager();
  return (
    <>
      <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
    </>
  );
};

const AuthLayout = () => {

  const { isDarkMode } = useThemeManager();
  return (
    <>
      <Outlet />
      <Footer isDarkMode={isDarkMode} />
    </>
  );
};


function App() {
  return (
    <Router>
      <Routes>

        <Route element={<AppLayout />}>
          <Route path="/" element={<PaginaPrincipal />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path='/configuracion' element={<Configuraciones />} />
          <Route path='/editar-perfil' element={<EditarPerfil/>} />
          <Route path='/notificaciones-config' element={<NotificacionesConfig/>} />
          <Route path='/idioma-region' element={<IdiomaRegion/>} />
          <Route path='/eliminar-cuenta' element={<EliminarCuenta/>} />
          <Route path='/editar-formas-pago' element={<EditarFormasPago/>} />
          <Route path='/historial-compras' element={<HistorialCompras/>} />
          <Route path='/cambiar-contrasena' element={<CambiarContrasena/>} />
          <Route path='/autenticacion-dos-factores' element={<AutenticacionDosFactores/>} />
          <Route path='/dispositivos-conectados' element={<DispositivosConectados/>} />
          <Route path='/politica-privacidad' element={<PoliticaPrivacidad/>} />
          <Route path='/vista-admin-boliche' element={<VistaAdminBoliche/>} />
          <Route path='/vista-administrador' element={<VistaAdministrador />} />
          <Route path="/calendario" element={<MiCalendario />} />
          <Route path="/favoritos" element={<Favoritos />} />
          <Route path="/vista-previa" element={<VistaPrevia />} />
          <Route path="/notificaciones" element={<Notificaciones />} />
          
        </Route>

        <Route element={<AuthLayout />}>
           <Route path="/login" element={<IniciarSesion/>} />
           <Route path="/registro" element={<Registrarse/>} />
           
        </Route>
      </Routes>
    </Router>

  );
}

export default App;