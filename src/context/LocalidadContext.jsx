import { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { LocalidadContext } from './contextos';
import { LOCALIDADES } from '../utils/localidades';
import { hayPistaSesion } from '../utils/sesionPista';

export const LocalidadProvider = ({ children }) => {
  const [localidadSeleccionada, setLocalidadSeleccionada] = useState(() => {
    const guardada = localStorage.getItem('localidadSeleccionada');
    return guardada || 'CAPITAL';
  });
  const [cargando, setCargando] = useState(true);

  // Cargar localidad del usuario autenticado al inicio
  useEffect(() => {
    const cargarLocalidadUsuario = async () => {
      // Visita anónima: no hay localidad de usuario que traer (y el servidor respondería 401).
      if (!hayPistaSesion()) {
        setCargando(false);
        return;
      }
      try {
        const response = await apiFetch('/usuarios/localidad-actual', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.localidad) {
            setLocalidadSeleccionada(data.localidad);
            localStorage.setItem('localidadSeleccionada', data.localidad);
          }
        }
      } catch {
        // sin localidad guardada en el servidor: se queda la local
      } finally {
        setCargando(false);
      }
    };

    cargarLocalidadUsuario();
  }, []);

  useEffect(() => {
    if (!cargando) {
      localStorage.setItem('localidadSeleccionada', localidadSeleccionada);
    }
  }, [localidadSeleccionada, cargando]);

  const getLocalidad = () => {
    return LOCALIDADES.find(loc => loc.id === localidadSeleccionada) || LOCALIDADES[0];
  };

  const cambiarLocalidad = async (nuevaLocalidadId) => {
    if (!LOCALIDADES.some(loc => loc.id === nuevaLocalidadId)) {
      console.error('Localidad no válida:', nuevaLocalidadId);
      return;
    }

    // Actualizar localmente primero para respuesta inmediata
    setLocalidadSeleccionada(nuevaLocalidadId);
    localStorage.setItem('localidadSeleccionada', nuevaLocalidadId);

    try {
      // Actualizar en el backend si el usuario está autenticado
      const response = await apiFetch('/usuarios/actualizar-localidad', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ localidad: nuevaLocalidadId })
      });

      if (response.ok) {
        console.log('Localidad actualizada exitosamente en backend:', nuevaLocalidadId);
      } else {
        console.warn('No se pudo actualizar en backend, manteniendo cambio local');
      }
    } catch (error) {
      console.error('Error al actualizar localidad:', error);
      // Mantener el cambio local aunque falle el backend
    }
  };

  const value = {
    localidadSeleccionada,
    localidadActual: getLocalidad(),
    localidades: LOCALIDADES,
    cambiarLocalidad,
    cargando,
  };

  return (
    <LocalidadContext.Provider value={value}>
      {children}
    </LocalidadContext.Provider>
  );
};
