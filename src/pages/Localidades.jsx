import { useLocalidad } from '../context/LocalidadContext';
import { useNavigate } from 'react-router-dom';
import '../css/paginas/configuracion.css';

function Localidades() {
  const { localidadSeleccionada, localidades, cambiarLocalidad } = useLocalidad();
  const navigate = useNavigate();

  const handleSelectLocalidad = (localidadId) => {
    cambiarLocalidad(localidadId);
    // Opcional: redirigir a la página principal después de seleccionar
    navigate('/');
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <h2>Selecciona tu Localidad</h2>
        <p style={{ marginBottom: '20px', color: 'var(--tinta-suave)' }}>
          Los eventos se filtrarán según la localidad seleccionada
        </p>

        <div className="localidades-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '15px',
          marginTop: '20px'
        }}>
          {localidades.map(localidad => (
            <button
              key={localidad.id}
              onClick={() => handleSelectLocalidad(localidad.id)}
              className={`localidad-card ${localidadSeleccionada === localidad.id ? 'active' : ''}`}
              style={{
                padding: '20px',
                border: localidadSeleccionada === localidad.id 
                  ? '2px solid var(--verde)' 
                  : '2px solid var(--borde-control)',
                borderRadius: '8px',
                background: localidadSeleccionada === localidad.id 
                  ? 'var(--elevado-hover)' 
                  : 'var(--elevado)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                textAlign: 'center'
              }}
            >
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.1rem' }}>
                {localidad.nombre}
              </h3>
              {localidad.alias !== localidad.nombre && (
                <p style={{ margin: 0, fontSize: '0.9rem', opacity: 0.7 }}>
                  {localidad.alias}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Localidades;
