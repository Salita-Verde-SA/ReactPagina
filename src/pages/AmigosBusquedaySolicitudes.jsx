import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';
import '../css/ProfileUser/AmigosBusquedaySolicitudes.css';

// Componente para un item de usuario en las listas
const UserItem = ({ user, type, onRemove, onAdd }) => {
  const navigate = useNavigate();
  
  // Construir URL de la foto de perfil o usar icono por defecto
  const fotoPerfilUrl = user.fotoPerfil && user.fotoPerfil.trim() !== '' && user.fotoPerfil !== 'null'
    ? `http://localhost:8090/api/usuarios/${user.id}/foto-perfil`
    : null;

  const handleClick = () => {
    navigate(`/perfil/${user.username}`);
  };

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
      <div className="action-buttons" onClick={(e) => e.stopPropagation()}>
        {type === 'seguidor' && onRemove && (
          <button className="remove-btn" onClick={() => onRemove(user.id)} title="Eliminar seguidor">
            <i className="bi bi-person-x-fill"></i>
          </button>
        )}
        {type === 'seguido' && onRemove && (
          <button className="remove-btn" onClick={() => onRemove(user.id)} title="Dejar de seguir">
            <i className="bi bi-person-dash-fill"></i>
          </button>
        )}
        {type === 'resultado' && onAdd && (
          <button className="add-btn" onClick={() => onAdd(user.id)} title="Seguir usuario">
            <i className="bi bi-person-plus-fill"></i>
          </button>
        )}
      </div>
    </div>
  );
};

function AmigosBusquedaySolicitudes() {
  const { usuario: currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determinar el tab activo basado en la ruta actual
  const determineActiveTab = () => {
    const path = location.pathname;
    if (path.includes('/seguidores')) return 'seguidores';
    if (path.includes('/seguidos')) return 'seguidos';
    if (path.includes('/busqueda')) return 'buscar';
    return 'buscar'; // Por defecto, mostrar búsqueda
  };
  
  const [activeTab, setActiveTab] = useState(determineActiveTab());
  const [seguidores, setSeguidores] = useState([]);
  const [seguidos, setSeguidos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Actualizar tab cuando cambia la ruta
  useEffect(() => {
    setActiveTab(determineActiveTab());
  }, [location.pathname]);

  // Cargar seguidores/seguidos cuando cambia el tab
  useEffect(() => {
    const cargarDatos = async () => {
      if (!currentUser || !currentUser.id) return;
      
      if (activeTab === 'seguidores' || activeTab === 'seguidos') {
        setIsLoading(true);
        try {
          if (activeTab === 'seguidores') {
            const seguidoresData = await UserService.obtenerSeguidores(currentUser.id);
            setSeguidores(seguidoresData);
          } else if (activeTab === 'seguidos') {
            const seguidosData = await UserService.obtenerSeguidos(currentUser.id);
            setSeguidos(seguidosData);
          }
        } catch (error) {
          console.error('Error al cargar datos:', error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    cargarDatos();
  }, [currentUser, activeTab]);

  // Buscar usuarios
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch('http://localhost:8090/api/usuarios', {
        credentials: 'include'
      });
      const usuarios = await response.json();
      
      // Filtrar por username
      const resultados = usuarios.filter(u => 
        u.username.toLowerCase().includes(searchTerm.toLowerCase()) &&
        u.id !== currentUser?.id // Excluir al usuario actual
      );
      
      setSearchResults(resultados);
    } catch (error) {
      console.error('Error al buscar usuarios:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRemoveFollower = async (userId) => {
    if (!currentUser) return;
    
    try {
      const response = await fetch(
        `http://localhost:8090/api/usuarios/${currentUser.id}/eliminar-seguidor/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        setSeguidores(seguidores.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al eliminar seguidor:', error);
    }
  };

  const handleUnfollow = async (userId) => {
    if (!currentUser) return;
    
    try {
      const response = await fetch(
        `http://localhost:8090/api/usuarios/${currentUser.id}/dejar-seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        setSeguidos(seguidos.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al dejar de seguir:', error);
    }
  };

  const handleFollowUser = async (userId) => {
    if (!currentUser) return;
    
    try {
      const response = await fetch(
        `http://localhost:8090/api/usuarios/${currentUser.id}/seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        // Opcional: actualizar la lista de seguidos
        const userData = await UserService.obtenerUsuario(userId);
        setSeguidos([...seguidos, userData]);
      }
    } catch (error) {
      console.error('Error al seguir usuario:', error);
    }
  };

  // Función para cambiar de tab y actualizar la URL
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'buscar') {
      navigate('/conexiones/busqueda');
    } else if (tab === 'seguidores') {
      navigate('/conexiones/seguidores');
    } else if (tab === 'seguidos') {
      navigate('/conexiones/seguidos');
    }
  };

  return (
    <div className="contenedor-principal-fondo friends-page">
      <div className="friends-container">
        <h2>Conexiones</h2>
        
        <div className="friends-tabs">
          <button 
            className={`tab-button ${activeTab === 'buscar' ? 'active' : ''}`} 
            onClick={() => handleTabChange('buscar')}
          >
            <i className="bi bi-search"></i> Buscar
          </button>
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

        {/* Barra de búsqueda */}
        <form className="search-bar-container" onSubmit={handleSearch}>
          <i className="bi bi-search search-icon"></i>
          <input 
            type="text" 
            placeholder="Buscar por nombre de usuario..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="search-input" 
          />
        </form>

        <div className="friends-content">
          {/* Tab de Búsqueda */}
          {activeTab === 'buscar' && (
            <div className="user-list">
              {isSearching ? (
                <p className="empty-list-message">Buscando...</p>
              ) : searchResults.length > 0 ? (
                searchResults.map(user => (
                  <UserItem 
                    key={user.id} 
                    user={user} 
                    type="resultado" 
                    onAdd={handleFollowUser} 
                  />
                ))
              ) : (
                <p className="empty-list-message">
                  {searchTerm ? 'No se encontraron usuarios.' : 'Ingresa un nombre de usuario para buscar.'}
                </p>
              )}
            </div>
          )}

          {/* Tab de Seguidores */}
          {activeTab === 'seguidores' && (
            <div className="user-list">
              {isLoading ? (
                <p className="empty-list-message">Cargando...</p>
              ) : seguidores.length > 0 ? (
                seguidores.map(user => (
                  <UserItem 
                    key={user.id} 
                    user={user} 
                    type="seguidor" 
                    onRemove={handleRemoveFollower} 
                  />
                ))
              ) : (
                <p className="empty-list-message">Aún no tienes seguidores.</p>
              )}
            </div>
          )}
          
          {/* Tab de Siguiendo */}
          {activeTab === 'seguidos' && (
            <div className="user-list">
              {isLoading ? (
                <p className="empty-list-message">Cargando...</p>
              ) : seguidos.length > 0 ? (
                seguidos.map(user => (
                  <UserItem 
                    key={user.id} 
                    user={user} 
                    type="seguido" 
                    onRemove={handleUnfollow} 
                  />
                ))
              ) : (
                <p className="empty-list-message">Aún no sigues a nadie.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AmigosBusquedaySolicitudes;