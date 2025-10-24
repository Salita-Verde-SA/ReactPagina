import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css'; // Reutilizamos el CSS

function EditarPerfil() {
  // Estados para los campos del formulario (ejemplo)
  const [nombre, setNombre] = useState('Usuario Actual');
  const [email, setEmail] = useState('usuario@ejemplo.com');
  const [telefono, setTelefono] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Aquí iría la lógica para guardar los cambios
    console.log('Guardando perfil:', { nombre, email, telefono });
    alert('Información guardada');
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
          <div className="form-group">
            <label htmlFor="nombre">Nombre de Usuario</label>
            <input
              type="text"
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>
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