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