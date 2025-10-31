import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

// Detectar si estamos en desarrollo o producción
const getApiUrl = () => {
  // Si estás accediendo desde otro dispositivo, usa la IP de tu máquina
  // En desarrollo, puedes usar una variable de entorno
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Si no hay variable de entorno, intentar detectar
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:8090/api';
  }
  
  // Para acceso desde red local, usar la IP del servidor
  return `http://${window.location.hostname}:8090/api`;
};

const API_URL = getApiUrl();

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);

  // Validar token al cargar la app
  useEffect(() => {
    validarSesion();
  }, []);

  const validarSesion = async () => {
    try {
      const response = await fetch(`${API_URL}/auth/validate`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.valido && data.usuario) {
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
      const response = await fetch(`${API_URL}/auth/login`, {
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
        body: JSON.stringify(datosUsuario),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          exito: false,
          mensaje: errorText || 'Error al registrar usuario'
        };
      }

      const usuarioCreado = await response.json();
      
      setUsuario(usuarioCreado);
      setAutenticado(true);
      
      return {
        exito: true,
        usuario: usuarioCreado
      };
    } catch (error) {
      console.error('Error en registro:', error);
      return {
        exito: false,
        mensaje: error.message || 'Error de conexión'
      };
    }
  };

  // Nueva función específica para registro de administradores
  const registerAdmin = async (datosAdmin) => {
    try {
      const response = await fetch('http://localhost:8090/api/auth/register-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(datosAdmin),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return {
          exito: false,
          mensaje: errorText || 'Error al registrar administrador'
        };
      }

      const resultado = await response.json();
      
      // Ahora resultado contiene: usuario, administrador y lugarPrincipal
      setUsuario(resultado.usuario);
      setAutenticado(true);
      
      return {
        exito: true,
        usuario: resultado.usuario,
        administrador: resultado.administrador,
        lugarPrincipal: resultado.lugarPrincipal
      };
    } catch (error) {
      console.error('Error en registro admin:', error);
      return {
        exito: false,
        mensaje: error.message || 'Error de conexión'
      };
    }
  };

  const logout = async () => {
    try {
      await fetch(`${API_URL}/auth/logout`, {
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

  const actualizarTema = async (temaOscuro) => {
    if (!usuario || !autenticado) return;
    
    try {
      const response = await fetch(`${API_URL}/usuarios/${usuario.id}/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ temaOscuro })
      });
      
      if (response.ok) {
        const usuarioActualizado = await response.json();
        setUsuario(usuarioActualizado);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error al actualizar tema:', error);
      return false;
    }
  };

  // Nueva función para actualizar username
  const actualizarUsername = async (nuevoUsername) => {
    try {
      if (!usuario) {
        return { exito: false, mensaje: 'No hay sesión activa' };
      }

      const response = await fetch(`${API_URL}/usuarios/${usuario.id}/username`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ username: nuevoUsername })
      });

      const data = await response.json();

      if (response.ok) {
        setUsuario(prevUsuario => ({
          ...prevUsuario,
          username: nuevoUsername
        }));
        
        return { exito: true, mensaje: 'Username actualizado correctamente' };
      } else {
        return { exito: false, mensaje: data.mensaje || 'Error al actualizar username' };
      }
    } catch (error) {
      console.error('Error al actualizar username:', error);
      return { exito: false, mensaje: 'Error de conexión al actualizar username' };
    }
  };

  // Nueva función para cambiar contraseña
  const cambiarContrasena = async (contrasenaActual, contrasenaNueva) => {
    try {
      const response = await fetch(
        `http://localhost:8090/api/usuarios/${usuario.id}/cambiar-contrasena`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ contrasenaActual, contrasenaNueva })
        }
      );

      const data = await response.json();

      if (response.ok) {
        return { exito: true, mensaje: data.mensaje };
      } else {
        return { exito: false, mensaje: data.mensaje };
      }
    } catch (error) {
      return { exito: false, mensaje: 'Error al cambiar la contraseña' };
    }
  };

  const deshabilitarCuenta = async () => {
    try {
      const response = await fetch(
        `http://localhost:8090/api/usuarios/${usuario.id}/deshabilitar`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      );

      const data = await response.json();

      if (response.ok) {
        await logout();
        return { exito: true, mensaje: data.mensaje };
      } else {
        return { exito: false, mensaje: data.mensaje };
      }
    } catch (error) {
      return { exito: false, mensaje: 'Error al deshabilitar la cuenta' };
    }
  };

  // Nueva función para actualizar foto de perfil
  const actualizarFotoPerfil = async (archivo) => {
    if (!usuario || !autenticado) return { exito: false, mensaje: 'No autenticado' };
    
    try {
      const formData = new FormData();
      formData.append('archivo', archivo);
      
      const response = await fetch(`${API_URL}/usuarios/${usuario.id}/foto-perfil`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (response.ok) {
        const usuarioActualizado = await response.json();
        setUsuario(usuarioActualizado);
        return { exito: true, usuario: usuarioActualizado };
      } else {
        const errorText = await response.text();
        console.error('Error del servidor:', errorText);
        
        // Intentar parsear como JSON
        try {
          const errorJson = JSON.parse(errorText);
          return { exito: false, mensaje: errorJson.mensaje || 'Error al subir imagen' };
        } catch {
          return { exito: false, mensaje: errorText || 'Error al subir imagen' };
        }
      }
    } catch (error) {
      console.error('Error al actualizar foto:', error);
      return { exito: false, mensaje: 'Error de conexión. Intenta nuevamente.' };
    }
  };

  // Nueva función para actualizar localidad (si es necesaria)
  const actualizarLocalidad = async (nuevaLocalidad) => {
    try {
      if (!usuario) {
        return { exito: false, mensaje: 'No hay sesión activa' };
      }

      const response = await fetch('http://localhost:8090/api/usuarios/actualizar-localidad', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ localidad: nuevaLocalidad })
      });

      const data = await response.json();

      if (response.ok) {
        setUsuario(prevUsuario => ({
          ...prevUsuario,
          localidad: nuevaLocalidad
        }));
        
        return { exito: true, mensaje: 'Localidad actualizada correctamente' };
      } else {
        return { exito: false, mensaje: data.mensaje || 'Error al actualizar localidad' };
      }
    } catch (error) {
      console.error('Error al actualizar localidad:', error);
      return { exito: false, mensaje: 'Error de conexión al actualizar localidad' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        autenticado,
        cargando,
        login,
        logout,
        register,
        registerAdmin, // <-- AÑADIR ESTA FUNCIÓN
        actualizarFotoPerfil,
        cambiarContrasena,
        deshabilitarCuenta,
        actualizarUsername,
        actualizarLocalidad,
        actualizarTema
      }}
    >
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