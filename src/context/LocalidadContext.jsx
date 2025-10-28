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
  // Cargar localidad desde localStorage o usar default
  const [localidadSeleccionada, setLocalidadSeleccionada] = useState(() => {
    const guardada = localStorage.getItem('localidadSeleccionada');
    return guardada || 'CAPITAL';
  });

  // Guardar en localStorage cuando cambie
  useEffect(() => {
    localStorage.setItem('localidadSeleccionada', localidadSeleccionada);
  }, [localidadSeleccionada]);

  // Obtener objeto completo de la localidad
  const getLocalidad = () => {
    return LOCALIDADES.find(loc => loc.id === localidadSeleccionada) || LOCALIDADES[0];
  };

  const cambiarLocalidad = (nuevaLocalidadId) => {
    if (LOCALIDADES.some(loc => loc.id === nuevaLocalidadId)) {
      setLocalidadSeleccionada(nuevaLocalidadId);
    }
  };

  const value = {
    localidadSeleccionada,
    localidadActual: getLocalidad(),
    localidades: LOCALIDADES,
    cambiarLocalidad,
  };

  return (
    <LocalidadContext.Provider value={value}>
      {children}
    </LocalidadContext.Provider>
  );
};
