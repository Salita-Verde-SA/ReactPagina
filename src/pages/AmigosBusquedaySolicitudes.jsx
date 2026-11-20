import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';
import '../css/ProfileUser/AmigosBusquedaySolicitudes.css';
import { apiFetch, construirUrl } from '../services/api';

// Componente para un item de usuario en las listas
const UserItem = ({ user, type, onRemove, onAdd }) => {
  const navigate = useNavigate();

  // Construir URL de la foto de perfil o usar icono por defecto
  const fotoPerfilUrl = user.fotoPerfil && user.fotoPerfil.trim() !== '' && user.fotoPerfil !== 'null'
    ? construirUrl(`/usuarios/${user.id}/foto-perfil`)
    : null;

  const handleClick = () => {
    navigate(`/perfil/${user.username}`);
  };

  return (
    <div className="user-item" onClick={handleClick} style={{ cursor: 'pointer' }}>
      {/* CAMBIO: Agregado user-item-header para responsividad */}
      <div className="user-item-header">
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
          {/* CAMBIO: Añadido 'small' para el nombre (requerido por el CSS) */}
          <small>@{user.username}</small>
        </div>
      </div>
      <div className="action-buttons" onClick={(e) => e.stopPropagation()}>
        {type === 'seguidor' && onRemove && (
          <button className="remove-btn" onClick={() => onRemove(user.id)} title="Eliminar seguidor">
            <i className="bi bi-person-x-fill"></i>
            {/* CAMBIO: Añadido span para texto (requerido por el CSS) */}
            <span>Eliminar</span>
          </button>
        )}
        {type === 'seguido' && onRemove && (
          <button className="remove-btn" onClick={() => onRemove(user.id)} title="Dejar de seguir">
            <i className="bi bi-person-dash-fill"></i>
            {/* CAMBIO: Añadido span para texto (requerido por el CSS) */}
            <span>Dejar de seguir</span>
          </button>
        )}
        {type === 'resultado' && onAdd && (
          <button className="add-btn" onClick={() => onAdd(user.id)} title="Seguir usuario">
            <i className="bi bi-person-plus-fill"></i>
            {/* CAMBIO: Añadido span para texto (requerido por el CSS) */}
            <span>Seguir</span>
          </button>
        )}
      </div>
    </div>
  );
};

const MIN_CARACTERES_BUSQUEDA = 2;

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

  // Lógica de búsqueda "global" (para la pestaña 'buscar')
  const ejecutarBusqueda = async (termino) => {
    // El backend exige al menos 2 caracteres (400 si no)
    if (termino.trim().length < MIN_CARACTERES_BUSQUEDA) {
      setSearchResults([]);
      setIsSearching(false); 
      return;
    }

    setIsSearching(true);
    try {
      // La búsqueda se resuelve en el servidor (máx. 20, solo vista pública, sin descargar todos los usuarios)
      const response = await apiFetch(`/usuarios/buscar?q=${encodeURIComponent(termino.trim())}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        setSearchResults([]);
        return;
      }
      const pagina = await response.json();
      const usuarios = Array.isArray(pagina?.contenido) ? pagina.contenido : [];

      setSearchResults(usuarios.filter(u => u.id !== currentUser?.id));
    } catch (error) {
      console.error('Error al buscar usuarios:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // useEffect para búsqueda "en vivo" (debouncing)
  useEffect(() => {
    // --- CAMBIO: Solo ejecutar la búsqueda API si estamos en 'buscar' ---
    if (activeTab !== 'buscar') {
      // Si no estamos en 'buscar', no hacemos nada aquí.
      // El filtrado de las otras listas se hace en el render.
      return;
    }
    // --- FIN CAMBIO ---

    const timerId = setTimeout(() => {
      ejecutarBusqueda(searchTerm);
    }, 500); 

    return () => {
      clearTimeout(timerId);
    };

  }, [searchTerm, currentUser, activeTab]); // Se ejecuta si cambia el término o el tab

  const handleFormSubmit = (e) => {
    e.preventDefault();
  };

  const handleRemoveFollower = async (userId) => {
    if (!currentUser) return;
    
    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/eliminar-seguidor/${userId}`,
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
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/dejar-seguir/${userId}`,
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
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        const userData = await UserService.obtenerUsuario(userId);
        setSeguidos([...seguidos, userData]);
        setSearchResults(searchResults.filter(u => u.id !== userId));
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

  // --- INICIO CAMBIO: Listas filtradas para 'seguidores' y 'seguidos' ---
  // Filtramos las listas locales en base al searchTerm
  const filteredSeguidores = seguidores.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSeguidos = seguidos.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );
  // --- FIN CAMBIO ---


  return (
    <div className="contenedor-principal-fondo friends-page" style={{ alignSelf: 'flex-start' }}>
      <div className="friends-container">

        {/* --- Estructura de Sidebar --- */}
        <div className="friends-sidebar">
          <h2>Conexiones</h2>
          <div className="friends-tabs">
            <button
              className={`tab-button ${activeTab === 'buscar' ? 'active' : ''}`}
              onClick={() => handleTabChange('buscar')}
            >
              <i className="bi bi-search"></i> <span>Buscar</span>
            </button>
            <button
              className={`tab-button ${activeTab === 'seguidores' ? 'active' : ''}`}
              onClick={() => handleTabChange('seguidores')}
            >
              <i className="bi bi-people-fill"></i> <span>Seguidores</span>
            </button>
            <button
              className={`tab-button ${activeTab === 'seguidos' ? 'active' : ''}`}
              onClick={() => handleTabChange('seguidos')}
            >
              <i className="bi bi-person-check-fill"></i> <span>Siguiendo</span>
            </button>
          </div>
        </div>


        <div className="friends-content">

          {/* La barra de búsqueda ahora funciona para todas las pestañas */}
          <form className="search-bar-container" onSubmit={handleFormSubmit}>
            <i className="bi bi-search search-icon"></i>
            <input
              type="text"
              placeholder="Buscar por nombre de usuario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </form>

          {/* Tab de Búsqueda (Sin cambios) */}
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
                  {searchTerm.trim().length >= MIN_CARACTERES_BUSQUEDA ? (
                    'No se encontraron usuarios.'
                  ) : (
                    'Ingresa al menos 2 caracteres para buscar.'
                  )}
                </p>
              )}
            </div>
          )}

          {/* --- INICIO CAMBIO: Tab de Seguidores actualizado --- */}
          {activeTab === 'seguidores' && (
            <div className="user-list">
              {isLoading ? (
                <p className="empty-list-message">Cargando...</p>
              ) : seguidores.length === 0 ? (
                <p className="empty-list-message">Aún no tienes seguidores.</p>
              ) : filteredSeguidores.length > 0 ? (
                // Usamos la lista FILTRADA para el map
                filteredSeguidores.map(user => (
                  <UserItem
                    key={user.id}
                    user={user}
                    type="seguidor"
                    onRemove={handleRemoveFollower}
                  />
                ))
              ) : (
                // Si la lista original tiene gente, pero la filtrada no...
                <p className="empty-list-message">No se encontraron seguidores que coincidan con "{searchTerm}".</p>
              )}
            </div>
          )}
          {/* --- FIN CAMBIO --- */}

          {/* --- INICIO CAMBIO: Tab de Siguiendo actualizado --- */}
          {activeTab === 'seguidos' && (
            <div className="user-list">
              {isLoading ? (
                <p className="empty-list-message">Cargando...</p>
              ) : seguidos.length === 0 ? (
                <p className="empty-list-message">Aún no sigues a nadie.</p>
              ) : filteredSeguidos.length > 0 ? (
                // Usamos la lista FILTRADA para el map
                filteredSeguidos.map(user => (
                  <UserItem
                    key={user.id}
                    user={user}
                    type="seguido"
                    onRemove={handleUnfollow}
                  />
                ))
              ) : (
                 // Si la lista original tiene gente, pero la filtrada no...
                <p className="empty-list-message">No sigues a nadie que coincida con "{searchTerm}".</p>
              )}
            </div>
          )}
          {/* --- FIN CAMBIO --- */}

        </div>
      </div >
    </div >
  );
}

export default AmigosBusquedaySolicitudes;