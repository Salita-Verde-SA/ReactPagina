import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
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

function AmigosBusquedaySolicitudes() {
  const { usuario: currentUser } = useAuth();
  const { tab } = useParams();
  const [activeTab, setActiveTab] = useState(tab || 'buscar');
  const [seguidores, setSeguidores] = useState([]);
  const [seguidos, setSeguidos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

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

  // --- INICIO CAMBIO: Lógica de búsqueda separada ---
  // Esta función ahora contiene la lógica de búsqueda
  const ejecutarBusqueda = async (termino) => {
    // Si el término está vacío, limpia los resultados y no busques
    if (!termino.trim()) {
      setSearchResults([]);
      setIsSearching(false); // Asegurarse de que no se quede "buscando..."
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
        u.username.toLowerCase().includes(termino.toLowerCase()) &&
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
  // --- FIN CAMBIO ---

  // --- INICIO CAMBIO: useEffect para búsqueda "en vivo" (debouncing) ---
  useEffect(() => {
    // No buscar si la pestaña no es 'buscar'
    if (activeTab !== 'buscar') {
      return;
    }

    // Iniciar el temporizador
    // Se ejecutará 500ms después de que el usuario deje de teclear
    const timerId = setTimeout(() => {
      ejecutarBusqueda(searchTerm);
    }, 500); // 500ms de espera (puedes ajustar este valor)

    // Función de limpieza: se ejecuta si el usuario vuelve a teclear
    // Esto cancela el temporizador anterior y evita búsquedas innecesarias
    return () => {
      clearTimeout(timerId);
    };

  }, [searchTerm, currentUser, activeTab]); // Se ejecuta cada vez que 'searchTerm' cambia
  // --- FIN CAMBIO ---

  // Esta función ahora solo previene el 'submit' del form (recarga de página)
  // si el usuario *igualmente* presiona Enter
  const handleFormSubmit = (e) => {
    e.preventDefault();
    // Ya no es necesario llamar a la búsqueda aquí, el useEffect se encarga
  };

  const handleRemoveFollower = async (userId) => {
    console.log(`Eliminar seguidor: ${userId}`);
    // TODO: Implementar eliminación de seguidor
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
        // Quitar al usuario seguido de los resultados de búsqueda para evitar seguirlo de nuevo
        setSearchResults(searchResults.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al seguir usuario:', error);
    }
  };

  return (
    <div className="contenedor-principal-fondo friends-page" style={{ alignSelf: 'flex-start' }}>
      <div className="friends-container">

        {/* --- Estructura de Sidebar --- */}
        <div className="friends-sidebar">
          {/* El ícono se añade automáticamente por el CSS que te pasé antes */}
          <h2>Conexiones</h2>

          {/* Las pestañas van DENTRO del sidebar */}
          <div className="friends-tabs">
            <button
              className={`tab-button ${activeTab === 'buscar' ? 'active' : ''}`}
              onClick={() => setActiveTab('buscar')}
            >
              <i className="bi bi-search"></i> <span>Buscar</span>
            </button>
            <button
              className={`tab-button ${activeTab === 'seguidores' ? 'active' : ''}`}
              onClick={() => setActiveTab('seguidores')}
            >
              <i className="bi bi-people-fill"></i> <span>Seguidores</span>
            </button>
            <button
              className={`tab-button ${activeTab === 'seguidos' ? 'active' : ''}`}
              onClick={() => setActiveTab('seguidos')}
            >
              <i className="bi bi-person-check-fill"></i> <span>Siguiendo</span>
            </button>
          </div>
        </div>
        {/* --- FIN CAMBIO --- */}


        <div className="friends-content">

          {/* --- INICIO CAMBIO: onSubmit modificado --- */}
          <form className="search-bar-container" onSubmit={handleFormSubmit}>
            <i className="bi bi-search search-icon"></i>
            <input
              type="text"
              placeholder="Buscar por nombre de usuario..."
              value={searchTerm}
              // Esto actualiza el estado, lo que dispara el useEffect
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </form>
          {/* --- FIN CAMBIO --- */}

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
                // Esta lógica ahora es correcta:
                <p className="empty-list-message">
                  {searchTerm ? (
                    // Si hay texto de búsqueda pero no resultados...
                    'No se encontraron usuarios.'
                  ) : (
                    // Si no hay texto de búsqueda...
                    'Ingresa un nombre de usuario para buscar.'
                  )}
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
                < p className="empty-list-message">Aún no tienes seguidores.</p>
              )}
            </div>
          )}
          {/* Tab de Siguiendo */}
          {activeTab === 'seguidos' && (
            <div className="user-list">
              {isLoading ? (
                < p className="empty-list-message">Cargando...</p>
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
      </div >
    </div >
  );
}

export default AmigosBusquedaySolicitudes;