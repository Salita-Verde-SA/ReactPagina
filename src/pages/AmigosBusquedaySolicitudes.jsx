import React, { useState } from 'react';
import { Link } from 'react-router-dom';
// Importa el nuevo CSS
import '../css/ProfileUser/AmigosBusquedaySolicitudes.css';

// --- Datos Mock (Simulados) ---
const mockAmigos = [
  { id: 'user1', username: 'Micaela Suarez', avatar: 'https://i.pravatar.cc/150?img=32' },
  { id: 'user2', username: 'Juan Perez', avatar: 'https://i.pravatar.cc/150?img=12' },
  { id: 'user3', username: 'Carlos Garcia', avatar: 'https://i.pravatar.cc/150?img=5' },
];

const mockSolicitudes = [
  { id: 'user4', username: 'Laura Martinez', avatar: 'https://i.pravatar.cc/150?img=25' },
  { id: 'user5', username: 'Pedro Ramirez', avatar: 'https://i.pravatar.cc/150?img=60' },
];
// --- Fin Datos Mock ---

// Componente para un item de usuario en las listas
const UserItem = ({ user, type, onAccept, onDecline, onRemove, onAdd }) => {
  return (
    <div className="user-item">
      <Link to={`/perfil/${user.id}`} className="user-avatar">
        <img src={user.avatar || '/img/profile.jpeg'} alt={user.username} />
      </Link>
      <div className="user-info">
        <Link to={`/perfil/${user.id}`}>
          <span>{user.username}</span>
        </Link>
        {/* Podrías añadir más info como "Te sigue" */}
      </div>
      <div className="action-buttons">
        {type === 'amigo' && (
          <button className="remove-btn" onClick={() => onRemove(user.id)} title="Eliminar amigo">
            <i className="bi bi-person-x-fill"></i>
          </button>
        )}
        {type === 'solicitud' && (
          <>
            <button className="accept-btn" onClick={() => onAccept(user.id)} title="Aceptar">
              <i className="bi bi-check-lg"></i>
            </button>
            <button className="decline-btn" onClick={() => onDecline(user.id)} title="Rechazar">
              <i className="bi bi-x-lg"></i>
            </button>
          </>
        )}
        {type === 'resultado' && (
          <button className="add-btn" onClick={() => onAdd(user.id)} title="Enviar solicitud">
            <i className="bi bi-person-plus-fill"></i>
          </button>
        )}
      </div>
    </div>
  );
};


function AmigosBusquedaySolicitudes() {
  const [activeTab, setActiveTab] = useState('buscar'); // 'amigos', 'buscar', 'solicitudes'
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]); // Inicia vacío

  // --- Manejadores de acciones (Simulados) ---
  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    console.log(`Buscando: ${searchTerm}`);
    // Simulación de búsqueda
    setSearchResults([
      { id: 'user6', username: 'UsuarioEncontrado1', avatar: 'https://i.pravatar.cc/150?img=50' },
      { id: 'user7', username: searchTerm, avatar: 'https://i.pravatar.cc/150?img=51' },
    ]);
  };

  const handleAccept = (userId) => console.log(`Aceptar solicitud de: ${userId}`);
  const handleDecline = (userId) => console.log(`Rechazar solicitud de: ${userId}`);
  const handleRemove = (userId) => console.log(`Eliminar amigo: ${userId}`);
  const handleAdd = (userId) => console.log(`Enviar solicitud a: ${userId}`);
  // --- Fin Manejadores ---

  return (
    <div className="contenedor-principal-fondo friends-page">
      <div className="friends-container">
        <h2>Amigos</h2>

        {/* --- Tabs --- */}
        <div className="friends-tabs">
          <button
            className={`tab-button ${activeTab === 'amigos' ? 'active' : ''}`}
            onClick={() => setActiveTab('amigos')}
          >
            <i className="bi bi-people-fill"></i> Mis Amigos
          </button>
          <button
            className={`tab-button ${activeTab === 'buscar' ? 'active' : ''}`}
            onClick={() => setActiveTab('buscar')}
          >
            <i className="bi bi-search"></i> Buscar
          </button>
          <button
            className={`tab-button ${activeTab === 'solicitudes' ? 'active' : ''}`}
            onClick={() => setActiveTab('solicitudes')}
          >
            <i className="bi bi-person-plus-fill"></i> Solicitudes ({mockSolicitudes.length}) {/* Contador opcional */}
          </button>
        </div>

        {/* --- Barra de Búsqueda (Siempre visible o condicional?) --- */}
        {/* La ponemos siempre visible por ahora */}
        <form className="search-bar-container" onSubmit={handleSearch}>
          <i className="bi bi-search search-icon"></i>
          <input
            type="text"
            placeholder="Buscar por nombre de usuario..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          {/* Botón opcional para submit */}
          {/* <button type="submit" className="search-button">Buscar</button> */}
        </form>

        {/* --- Contenido Dinámico --- */}
        <div className="friends-content">
          {/* --- Pestaña Mis Amigos --- */}
          {activeTab === 'amigos' && (
            <div className="user-list">
              {mockAmigos.length > 0 ? (
                mockAmigos.map(user => (
                  <UserItem key={user.id} user={user} type="amigo" onRemove={handleRemove} />
                ))
              ) : (
                <p className="empty-list-message">Aún no tienes amigos.</p>
              )}
            </div>
          )}

          {/* --- Pestaña Buscar --- */}
          {activeTab === 'buscar' && (
            <div className="user-list">
              {searchResults.length > 0 ? (
                searchResults.map(user => (
                  <UserItem key={user.id} user={user} type="resultado" onAdd={handleAdd} />
                ))
              ) : (
                <p className="empty-list-message">
                  {searchTerm ? 'No se encontraron usuarios.' : 'Ingresa un nombre de usuario para buscar.'}
                </p>
              )}
            </div>
          )}

          {/* --- Pestaña Solicitudes --- */}
          {activeTab === 'solicitudes' && (
            <div className="user-list">
              {mockSolicitudes.length > 0 ? (
                mockSolicitudes.map(user => (
                  <UserItem
                    key={user.id}
                    user={user}
                    type="solicitud"
                    onAccept={handleAccept}
                    onDecline={handleDecline}
                  />
                ))
              ) : (
                <p className="empty-list-message">No tienes solicitudes pendientes.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AmigosBusquedaySolicitudes;