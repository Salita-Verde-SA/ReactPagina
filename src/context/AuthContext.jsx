import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);

  // Validar token al cargar la app
  useEffect(() => {
    validarSesion();
  }, []);

  const validarSesion = async () => {
    try {
      const response = await fetch('http://localhost:8090/api/auth/validate', {
        credentials: 'include' // Importante para enviar cookies
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.valido) {
          setUsuario(data.usuario);
          setAutenticado(true);
        } else {
          setUsuario(null);
          setAutenticado(false);
        }
      } else {
        setUsuario(null);
        setAutenticado(false);
      }
    } catch (error) {
      console.error('Error validando sesión:', error);
      setUsuario(null);
      setAutenticado(false);
    } finally {
      setCargando(false);
    }
  };

  const login = async (username, password) => {
    try {
      const response = await fetch('http://localhost:8090/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (response.ok && data.usuario) {
        setUsuario(data.usuario);
        setAutenticado(true);
        return { exito: true, mensaje: data.mensaje };
      } else {
        return { exito: false, mensaje: data.mensaje || 'Error al iniciar sesión' };
      }
    } catch (error) {
      console.error('Error en login:', error);
      return { exito: false, mensaje: 'Error de conexión' };
    }
  };

  const register = async (datosUsuario) => {
    try {
      const response = await fetch('http://localhost:8090/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(datosUsuario)
      });

      const data = await response.json();

      if (response.ok && data.usuario) {
        setUsuario(data.usuario);
        setAutenticado(true);
        return { exito: true, mensaje: data.mensaje };
      } else {
        return { exito: false, mensaje: data.mensaje || 'Error al registrarse' };
      }
    } catch (error) {
      console.error('Error en registro:', error);
      return { exito: false, mensaje: 'Error de conexión' };
    }
  };

  const logout = async () => {
    try {
      await fetch('http://localhost:8090/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      setUsuario(null);
      setAutenticado(false);
    }
  };

  return (
    <AuthContext.Provider value={{
      usuario,
      autenticado,
      cargando,
      login,
      register,
      logout,
      validarSesion
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};
