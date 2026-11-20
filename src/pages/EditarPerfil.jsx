import React, { useState, useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css'; // Reutilizamos el CSS
import { ModalContext } from '../context/ModalContext'; // Importa el contexto

function EditarPerfil() {
  const [nombre, setNombre] = useState('Usuario Actual');
  const [email, setEmail] = useState('usuario@ejemplo.com');
  const [telefono, setTelefono] = useState('');
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto

  const handleSubmit = (e) => {
    e.preventDefault();
    // Aquí iría la lógica para guardar los cambios en la API
    console.log('Guardando perfil:', { nombre, email, telefono });
    // Reemplaza alert con showModal
    showModal(
      'Perfil Actualizado',
      'Tu información personal ha sido guardada correctamente.',
      'success'
    );
    // Podrías redirigir al usuario o simplemente mostrar el mensaje
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        {/* Enlace para volver */}
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Editar Información Personal</h2>

        <form onSubmit={handleSubmit} className="settings-form">
          {/* <div className="form-group">
            <label htmlFor="nombre">Nombre de Usuario</label>
            <input
              type="text"
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div> */}
          <div className="form-group">
            <label htmlFor="email">Correo Electrónico</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="telefono">Teléfono (Opcional)</label>
            <input
              type="tel"
              id="telefono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </div>
          {/* Puedes añadir más campos: fecha nacimiento, etc. */}

          <button type="submit" className="button primary">Guardar Cambios</button>
        </form>
      </div>
    </div>
  );
}

export default EditarPerfil;