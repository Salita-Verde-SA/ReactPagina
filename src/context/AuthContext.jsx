import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch, alRecibir401 } from '../services/api';
import { AuthContext } from './contextos';
import { hayPistaSesion, marcarSesion, olvidarSesion } from '../utils/sesionPista';

/** Lee el mensaje de error del backend (`{mensaje}`); si no es JSON usa el texto o el valor por defecto. */
async function leerMensajeError(response, porDefecto) {
  try {
    const texto = await response.text();
    if (!texto) return porDefecto;
    try {
      const datos = JSON.parse(texto);
      return datos?.mensaje || porDefecto;
    } catch {
      return texto;
    }
  } catch {
    return porDefecto;
  }
}


export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);
  // Se vence una sesión que estaba iniciada (401 o /auth/validate inválido); nunca para quien no había iniciado.
  const [sesionVencida, setSesionVencida] = useState(false);
  const autenticadoRef = useRef(false);
  useEffect(() => {
    autenticadoRef.current = autenticado;
  }, [autenticado]);

  const vencerSesion = useCallback(() => {
    if (!autenticadoRef.current) return;
    autenticadoRef.current = false;
    olvidarSesion();
    setUsuario(null);
    setAutenticado(false);
    setSesionVencida(true);
  }, []);
  const reconocerSesionVencida = useCallback(() => setSesionVencida(false), []);

  // Un 401 en cualquier petición de la app con la sesión iniciada la da por vencida
  useEffect(() => alRecibir401(vencerSesion), [vencerSesion]);

  // Validar token al cargar la app
  useEffect(() => {
    validarSesion({ soloConPista: true });
  }, []);

  const validarSesion = async ({ soloConPista = false } = {}) => {
    const habiaSesion = autenticadoRef.current;
    // Sin pista de sesión (visita anónima) no se pregunta al servidor: respondería 401 y ensuciaría la consola.
    if (soloConPista && !habiaSesion && !hayPistaSesion()) {
      setUsuario(null);
      setAutenticado(false);
      setCargando(false);
      return;
    }
    try {
      const response = await apiFetch(`/auth/validate`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.valido && data.usuario) {
          setUsuario(data.usuario);
          setAutenticado(true);
          marcarSesion();
        } else {
          olvidarSesion();
          if (habiaSesion) setSesionVencida(true);
          setUsuario(null);
          setAutenticado(false);
        }
      } else {
        if (response.status === 401) olvidarSesion();
        if (habiaSesion && response.status === 401) setSesionVencida(true);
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
      const response = await apiFetch(`/auth/login`, {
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
        marcarSesion();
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
      const response = await apiFetch('/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(datosUsuario),
      });

      if (!response.ok) {
        return {
          exito: false,
          mensaje: await leerMensajeError(response, 'Error al registrar usuario')
        };
      }

      // La respuesta es { usuario, mensaje }: el usuario autenticado es solo el campo `usuario`
      const data = await response.json();
      
      setUsuario(data.usuario);
      setAutenticado(true);
      marcarSesion();
      
      return {
        exito: true,
        usuario: data.usuario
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
      const response = await apiFetch('/auth/register-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(datosAdmin),
      });

      if (!response.ok) {
        return {
          exito: false,
          mensaje: await leerMensajeError(response, 'Error al registrar administrador')
        };
      }

      const resultado = await response.json();
      marcarSesion();
      
      // resultado.usuario solo trae ids; se recarga el usuario completo (con roles) desde /auth/validate
      await validarSesion();
      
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
      await apiFetch(`/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      olvidarSesion();
      setUsuario(null);
      setAutenticado(false);
    }
  };

  const actualizarTema = async (temaOscuro) => {
    if (!usuario || !autenticado) return;
    
    try {
      const response = await apiFetch(`/usuarios/${usuario.id}/settings`, {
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

      const response = await apiFetch(`/usuarios/${usuario.id}/username`, {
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
      const response = await apiFetch(
        `/usuarios/${usuario.id}/cambiar-contrasena`,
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
    } catch {
      return { exito: false, mensaje: 'Error al cambiar la contraseña' };
    }
  };

  const deshabilitarCuenta = async () => {
    try {
      const response = await apiFetch(
        `/usuarios/${usuario.id}/deshabilitar`,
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
    } catch {
      return { exito: false, mensaje: 'Error al deshabilitar la cuenta' };
    }
  };

  // Nueva función para actualizar foto de perfil
  const actualizarFotoPerfil = async (archivo) => {
    if (!usuario || !autenticado) return { exito: false, mensaje: 'No autenticado' };
    
    try {
      const formData = new FormData();
      formData.append('archivo', archivo);
      
      const response = await apiFetch(`/usuarios/${usuario.id}/foto-perfil`, {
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
      return { exito: false, mensaje: 'Error de conexión. Intentá nuevamente.' };
    }
  };

  // Nueva función para actualizar localidad (si es necesaria)
  const actualizarLocalidad = async (nuevaLocalidad) => {
    try {
      if (!usuario) {
        return { exito: false, mensaje: 'No hay sesión activa' };
      }

      const response = await apiFetch('/usuarios/actualizar-localidad', {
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

  // Mezcla campos nuevos del usuario (p. ej. la respuesta de editar perfil) sin perder los demás
  const actualizarUsuario = (datos) => {
    if (!datos) return;
    setUsuario(prev => ({ ...prev, ...datos }));
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        roles: Array.isArray(usuario?.roles) ? usuario.roles : [],
        autenticado,
        sesionVencida,
        reconocerSesionVencida,
        cargando,
        login,
        logout,
        register,
        registerAdmin,
        validarSesion,
        actualizarUsuario,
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
