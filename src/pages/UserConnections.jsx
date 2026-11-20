import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { UserService } from '../services/UserService';
import { useAuth } from '../context/AuthContext';
import '../css/ProfileUser/AmigosBusquedaySolicitudes.css';
import { apiFetch, construirUrl } from '../services/api';

// Reutilizar el componente UserItem
const UserItem = ({ user, type, onAction }) => {
  const navigate = useNavigate();
  const { usuario: currentUser } = useAuth();
  
  const fotoPerfilUrl = user.fotoPerfil && user.fotoPerfil.trim() !== '' && user.fotoPerfil !== 'null'
    ? construirUrl(`/usuarios/${user.id}/foto-perfil`)
    : null;

  const handleClick = () => {
    navigate(`/perfil/${user.username}`);
  };

  const isCurrentUser = currentUser && currentUser.id === user.id;

  return (
    <div className="user-item" onClick={handleClick} style={{ cursor: 'pointer' }}>
      <div className="user-avatar">
        {fotoPerfilUrl ? (
          <img src={fotoPerfilUrl} alt={user.username} />
        ) : (
          <div className="user-avatar-placeholder">
            <i className="bi bi-person-circle"></i>
          </div>
        )}
      </div>
      <div className="user-info">
        <span>{user.username}</span>
      </div>
      {!isCurrentUser && onAction && (
        <div className="action-buttons" onClick={(e) => e.stopPropagation()}>
          <button className="add-btn" onClick={() => onAction(user.id)} title="Seguir usuario">
            <i className="bi bi-person-plus-fill"></i>
          </button>
        </div>
      )}
    </div>
  );
};

function UserConnections() {
  const { username, tab } = useParams(); // tab puede ser 'seguidores' o 'seguidos'
  const navigate = useNavigate();
  const location = useLocation();
  const { usuario: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(tab || 'seguidores');

  // Cargar datos del usuario del perfil
  useEffect(() => {
    const cargarUsuario = async () => {
      try {
        const userData = await UserService.obtenerUsuarioPorUsername(username);
        setProfileUser(userData);
      } catch (error) {
        console.error('Error al cargar usuario:', error);
        navigate('/404');
      }
    };
    cargarUsuario();
  }, [username, navigate]);

  // Cargar conexiones cuando cambia el tab o el usuario
  useEffect(() => {
    const cargarConexiones = async () => {
      if (!profileUser) return;
      
      setIsLoading(true);
      try {
        if (activeTab === 'seguidores') {
          const data = await UserService.obtenerSeguidores(profileUser.id);
          setConnections(data);
        } else {
          const data = await UserService.obtenerSeguidos(profileUser.id);
          setConnections(data);
        }
      } catch (error) {
        console.error('Error al cargar conexiones:', error);
      } finally {
        setIsLoading(false);
      }
    };

    cargarConexiones();
  }, [profileUser, activeTab]);

  const handleFollowUser = async (userId) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    
    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        // Actualizar la lista si es necesario
        console.log('Usuario seguido exitosamente');
      }
    } catch (error) {
      console.error('Error al seguir usuario:', error);
    }
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    navigate(`/perfil/${username}/${newTab}`);
  };

  if (!profileUser) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>Cargando...</div>;
  }

  const isOwnProfile = currentUser && currentUser.id === profileUser.id;

  return (
    <div className="contenedor-principal-fondo friends-page">
      <div className="friends-container">
        <div style={{ marginBottom: '20px' }}>
          <button 
            onClick={() => navigate(`/perfil/${username}`)}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--color-letra)', 
              cursor: 'pointer',
              fontSize: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <i className="bi bi-arrow-left"></i> Volver al perfil
          </button>
        </div>

        <h2>Conexiones de {profileUser.username}</h2>
        
        <div className="friends-tabs">
          <button 
            className={`tab-button ${activeTab === 'seguidores' ? 'active' : ''}`} 
            onClick={() => handleTabChange('seguidores')}
          >
            <i className="bi bi-people-fill"></i> Seguidores
          </button>
          <button 
            className={`tab-button ${activeTab === 'seguidos' ? 'active' : ''}`} 
            onClick={() => handleTabChange('seguidos')}
          >
            <i className="bi bi-person-check-fill"></i> Siguiendo
          </button>
        </div>

        <div className="friends-content">
          <div className="user-list">
            {isLoading ? (
              <p className="empty-list-message">Cargando...</p>
            ) : connections.length > 0 ? (
              connections.map(user => (
                <UserItem 
                  key={user.id} 
                  user={user} 
                  type="connection"
                  onAction={!isOwnProfile ? handleFollowUser : null}
                />
              ))
            ) : (
              <p className="empty-list-message">
                {activeTab === 'seguidores' 
                  ? 'Aún no tiene seguidores.' 
                  : 'Aún no sigue a nadie.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserConnections;
