import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/AmigosBusquedaySolicitudes.css';

// ... (Datos Mock sin cambios)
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
      {/* --- CAMBIO: Enlace apunta a la ruta dinámica con username --- */}
      <Link to={`/perfil/${user.username}`} className="user-avatar">
        <img src={user.avatar || '/img/profile.jpeg'} alt={user.username} />
      </Link>
      <div className="user-info">
        {/* --- CAMBIO: Enlace apunta a la ruta dinámica con username --- */}
        <Link to={`/perfil/${user.username}`}>
          <span>{user.username}</span>
        </Link>
      </div>
      <div className="action-buttons">
        {/* ... (botones sin cambios) ... */}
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
   // ... (estados y manejadores sin cambios) ...
    const [activeTab, setActiveTab] = useState('buscar');
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const handleSearch = (e) => {
        e.preventDefault();
        if (!searchTerm.trim()) { setSearchResults([]); return; }
        console.log(`Buscando: ${searchTerm}`);
        setSearchResults([
          { id: 'user6', username: 'UsuarioEncontrado1', avatar: 'https://i.pravatar.cc/150?img=50' },
          { id: 'user7', username: searchTerm, avatar: 'https://i.pravatar.cc/150?img=51' },
          // Simula encontrar a uno de los mocks si buscas su nombre exacto
          ...mockAmigos.filter(u => u.username.toLowerCase() === searchTerm.toLowerCase()),
          ...mockSolicitudes.filter(u => u.username.toLowerCase() === searchTerm.toLowerCase())
        ]);
    };
    const handleAccept = (userId) => console.log(`Aceptar solicitud de: ${userId}`);
    const handleDecline = (userId) => console.log(`Rechazar solicitud de: ${userId}`);
    const handleRemove = (userId) => console.log(`Eliminar amigo: ${userId}`);
    const handleAdd = (userId) => console.log(`Enviar solicitud a: ${userId}`);

  return (
    <div className="contenedor-principal-fondo friends-page">
      <div className="friends-container">
        {/* ... (Título, Tabs, Barra de búsqueda - sin cambios) ... */}
         <h2>Amigos</h2>
         <div className="friends-tabs">
            {/* ... */}
            <button className={`tab-button ${activeTab === 'amigos' ? 'active' : ''}`} onClick={() => setActiveTab('amigos')} > <i className="bi bi-people-fill"></i> Mis Amigos </button>
            <button className={`tab-button ${activeTab === 'buscar' ? 'active' : ''}`} onClick={() => setActiveTab('buscar')} > <i className="bi bi-search"></i> Buscar </button>
            {/* <button className={`tab-button ${activeTab === 'solicitudes' ? 'active' : ''}`} onClick={() => setActiveTab('solicitudes')} > <i className="bi bi-person-plus-fill"></i> Solicitudes ({mockSolicitudes.length}) </button> */}
         </div>
         <form className="search-bar-container" onSubmit={handleSearch}>
            <i className="bi bi-search search-icon"></i>
            <input type="text" placeholder="Buscar por nombre de usuario..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="search-input" />
         </form>

        {/* --- Contenido Dinámico (sin cambios en la lógica, usa UserItem actualizado) --- */}
        <div className="friends-content">
          {activeTab === 'amigos' && ( <div className="user-list"> {mockAmigos.length > 0 ? mockAmigos.map(user => <UserItem key={user.id} user={user} type="amigo" onRemove={handleRemove} />) : <p className="empty-list-message">Aún no tienes amigos.</p>} </div> )}
          {activeTab === 'buscar' && ( <div className="user-list"> {searchResults.length > 0 ? searchResults.map(user => <UserItem key={user.id} user={user} type="resultado" onAdd={handleAdd} />) : <p className="empty-list-message">{searchTerm ? 'No se encontraron usuarios.' : 'Ingresa un nombre de usuario para buscar.'}</p>} </div> )}
          {activeTab === 'solicitudes' && ( <div className="user-list"> {mockSolicitudes.length > 0 ? mockSolicitudes.map(user => <UserItem key={user.id} user={user} type="solicitud" onAccept={handleAccept} onDecline={handleDecline} />) : <p className="empty-list-message">No tienes solicitudes pendientes.</p>} </div> )}
        </div>
      </div>
    </div>
  );
}

export default AmigosBusquedaySolicitudes;