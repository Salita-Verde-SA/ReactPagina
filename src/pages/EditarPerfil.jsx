import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css'; // Reutilizamos el CSS
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';

function EditarPerfil() {
  const { usuario, actualizarUsuario } = useAuth();
  const { showModal } = useContext(ModalContext);
  const [nombre, setNombre] = useState(usuario?.nombre || '');
  const [apellido, setApellido] = useState(usuario?.apellido || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [guardando, setGuardando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (guardando || !usuario?.id) return;

    setGuardando(true);
    try {
      const actualizado = await UserService.actualizarUsuario(usuario.id, {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim(),
      });
      actualizarUsuario(actualizado);
      showModal(
        'Perfil Actualizado',
        'Tu información personal ha sido guardada correctamente.',
        'success'
      );
    } catch (error) {
      // Se conservan los valores escritos para que el usuario pueda corregirlos
      showModal('Error', error.message || 'No se pudo guardar tu información.', 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Editar Información Personal</h2>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-group">
            <label htmlFor="nombre">Nombre</label>
            <input
              type="text"
              id="nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="apellido">Apellido</label>
            <input
              type="text"
              id="apellido"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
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

          <button type="submit" className="button primary" disabled={guardando}>Guardar Cambios</button>
        </form>
      </div>
    </div>
  );
}

export default EditarPerfil;
