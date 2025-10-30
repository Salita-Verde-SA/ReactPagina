import { createContext, useState, useContext, useEffect } from 'react';

const LocalidadContext = createContext();

export const useLocalidad = () => {
  const context = useContext(LocalidadContext);
  if (!context) {
    throw new Error('useLocalidad debe usarse dentro de LocalidadProvider');
  }
  return context;
};

// Lista de localidades de Mendoza
export const LOCALIDADES = [
  { id: 'CAPITAL', nombre: 'Capital', alias: 'Ciudad de Mendoza' },
  { id: 'GUAYMALLEN', nombre: 'Guaymallén', alias: 'Guaymallén' },
  { id: 'GODOY_CRUZ', nombre: 'Godoy Cruz', alias: 'Godoy Cruz' },
  { id: 'MAIPU', nombre: 'Maipú', alias: 'Maipú' },
  { id: 'LAS_HERAS', nombre: 'Las Heras', alias: 'Las Heras' },
  { id: 'LUJAN_DE_CUYO', nombre: 'Luján de Cuyo', alias: 'Luján' },
  { id: 'SAN_MARTIN', nombre: 'San Martín', alias: 'Gral. San Martín' },
  { id: 'JUNIN', nombre: 'Junín', alias: 'Junín' },
  { id: 'RIVADAVIA', nombre: 'Rivadavia', alias: 'Rivadavia' },
  { id: 'LA_PAZ', nombre: 'La Paz', alias: 'La Paz' },
  { id: 'SANTA_ROSA', nombre: 'Santa Rosa', alias: 'Santa Rosa' },
  { id: 'TUNUYAN', nombre: 'Tunuyán', alias: 'Tunuyán' },
  { id: 'TUPUNGATO', nombre: 'Tupungato', alias: 'Tupungato' },
  { id: 'SAN_CARLOS', nombre: 'San Carlos', alias: 'San Carlos' },
  { id: 'SAN_RAFAEL', nombre: 'San Rafael', alias: 'San Rafael' },
  { id: 'GENERAL_ALVEAR', nombre: 'General Alvear', alias: 'Alvear' },
  { id: 'MALARGUE', nombre: 'Malargüe', alias: 'Malargüe' },
];

export const LocalidadProvider = ({ children }) => {
  const [localidadSeleccionada, setLocalidadSeleccionada] = useState(() => {
    const guardada = localStorage.getItem('localidadSeleccionada');
    return guardada || 'CAPITAL';
  });
  const [cargando, setCargando] = useState(true);

  // Cargar localidad del usuario autenticado al inicio
  useEffect(() => {
    const cargarLocalidadUsuario = async () => {
      try {
        const response = await fetch('http://localhost:8090/api/usuarios/localidad-actual', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.localidad) {
            setLocalidadSeleccionada(data.localidad);
            localStorage.setItem('localidadSeleccionada', data.localidad);
          }
        }
      } catch (error) {
        console.log('No se pudo cargar localidad del usuario (posiblemente no autenticado)');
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
      const response = await fetch('http://localhost:8090/api/usuarios/actualizar-localidad', {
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
