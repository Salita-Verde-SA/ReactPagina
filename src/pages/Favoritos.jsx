import React, { useState } from 'react';
import { Link } from 'react-router-dom'; // Import Link for navigation
import '../css/ProfileUser/Favoritos.css'; // Import updated CSS

// --- Example Data for Liked Events ---
const likedEventsInitial = [
    { id: 1, nombre: 'Fiesta Bresh', fecha: '26 Oct, 2025 - 21:00', lugar: 'Estadio Obras', img: '/img/img-eventos/image 1.png' },
    { id: 3, nombre: 'Techno Night', fecha: '26 Oct, 2025 - 23:30', lugar: 'Crobar', img: '/img/img-eventos/image 13.png' },
    { id: 100, nombre: 'Evento de Viernes', fecha: '24 Oct, 2025 - 20:00', lugar: 'Club Central', img: '/img/img-eventos/image 15.png' },
    { id: 4, nombre: 'Halloween Party', fecha: '01 Nov, 2025 - 23:59', lugar: 'Palacio Alsina', img: '/img/img-eventos/image 18.png' },
    { id: 5, nombre: 'Concierto Acústico', fecha: '15 Nov, 2025 - 19:00', lugar: 'Vorterix', img: '/img/img-eventos/image 24.png' },
    { id: 6, nombre: 'Noche de Cachengue', fecha: '28 Oct, 2025 - 22:00', lugar: 'Club Severino', img: '/img/img-eventos/image 26.png' },
    { id: 7, nombre: 'Festival Electrónico', fecha: '08 Nov, 2025 - 18:00', lugar: 'Campo Argentino de Polo', img: '/img/img-eventos/image 27.png' },
];

// --- Example Data for Events Attended with Friends ---
const attendedEventsWithFriends = [
     {
        id: 201,
        nombre: 'After Office Sunset',
        fecha: '17 Oct, 2025', // Past event
        lugar: 'Sky Bar Mendoza',
        img: '/img/img-eventos/fiesta.jpg',
        amigos: [ // List of friends who attended
            { id: 'f1', src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
            { id: 'f2', src: '/img/Perfiles/👊🏼bam.jpg', alt: 'Amigo 2' },
        ]
    },
     {
        id: 202,
        nombre: 'Peña Folklórica',
        fecha: '10 Oct, 2025', // Past event
        lugar: 'Club Hípico',
        img: '/img/img-eventos/image 15.png',
        amigos: [
            { id: 'f1', src: '/img/Perfiles/descarga (1).jpg', alt: 'Amigo 1' },
            { id: 'f3', src: '/img/Perfiles/apocositputo.jpg', alt: 'Amigo 3' },
            { id: 'f4', src: '/img/Perfiles/si.jpg', alt: 'Amigo 4' },
            { id: 'f5', src: '/img/Perfiles/mishivinito.jpg', alt: 'Amigo 5' }, // More than limit
        ]
    },
];

// --- Helper Component for Friend Avatars ---
const FriendAvatars = ({ amigos = [], limit = 3 }) => {
    const visibleFriends = amigos.slice(0, limit);
    const hiddenFriendsCount = amigos.length - limit;

    return (
        <div className="attended-friends">
            {visibleFriends.map(amigo => (
                <img key={amigo.id} src={amigo.src} alt={amigo.alt} className="attended-friends__avatar" title={amigo.alt} />
            ))}
            {hiddenFriendsCount > 0 && (
                <div className="attended-friends__more">
                    +{hiddenFriendsCount}
                </div>
            )}
        </div>
    );
};


function Favoritos() {
    // State to manage liked events (allows removing them)
    const [likedEvents, setLikedEvents] = useState(likedEventsInitial);
    
    // NUEVO: State for active tab
    const [activeTab, setActiveTab] = useState('liked'); // 'liked' or 'attended'
    
    // NUEVO: State for search term
    const [searchTerm, setSearchTerm] = useState('');
    
    // NUEVO: State to manage the fade-out animation
    const [unlikingEventId, setUnlikingEventId] = useState(null);

    // MODIFICADO: Function to handle removing a liked event with animation
    const handleUnlikeEvent = (idToRemove) => {
        setUnlikingEventId(idToRemove); // Trigger animation
        
        // Wait for animation to finish before removing from state
        setTimeout(() => {
            setLikedEvents(currentEvents => currentEvents.filter(event => event.id !== idToRemove));
            setUnlikingEventId(null); // Reset animation state
        }, 300); // Must match CSS animation duration
    };

    // NUEVO: Filter logic based on search term and active tab
    const filteredLikedEvents = likedEvents.filter(event =>
        event.nombre.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredAttendedEvents = attendedEventsWithFriends.filter(event =>
        event.nombre.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="page-container">
            <div className="liked-events-container">

                {/* NUEVO: Header with Title, Tabs, and Search */}
                <div className="favoritos-header">
                    <h1>Mis Eventos</h1>
                    <div className="search-and-tabs">
                        <div className="favoritos-tabs">
                            <button
                                className={`tab-btn ${activeTab === 'liked' ? 'active' : ''}`}
                                onClick={() => setActiveTab('liked')}
                            >
                                <i className="bi bi-heart-fill"></i> Me Gusta
                            </button>
                            <button
                                className={`tab-btn ${activeTab === 'attended' ? 'active' : ''}`}
                                onClick={() => setActiveTab('attended')}
                            >
                                <i className="bi bi-people-fill"></i> Asistidos
                            </button>
                        </div>
                        <div className="favoritos-search">
                            <i className="bi bi-search"></i>
                            <input
                                type="text"
                                placeholder="Buscar en eventos..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                {/* --- Liked Events Section (Conditional) --- */}
                {activeTab === 'liked' && (
                    <>
                        {filteredLikedEvents.length > 0 ? (
                            <div className="liked-events-grid">
                                {filteredLikedEvents.map(event => (
                                    <div 
                                        key={event.id} 
                                        // MODIFICADO: Add animation class
                                        className={`liked-event-card ${unlikingEventId === event.id ? 'unliking' : ''}`}
                                    >
                                        <img src={event.img} alt={event.nombre} className="liked-event-card__img" />
                                        <div className="liked-event-card__info">
                                            <span className="liked-event-card__title">{event.nombre}</span>
                                            <span className="liked-event-card__details">{event.fecha}</span>
                                            <span className="liked-event-card__details">{event.lugar}</span>
                          _           </div>
                                        <div className="liked-event-card__actions">
                                            {/* MODIFICADO: Use Link for navigation */}
                                            <Link to={`/evento/${event.id}`} className="liked-event-card__btn liked-event-card__btn--details">
                                                Ver Detalles
                                            </Link>
                                            <button
                                                className="liked-event-card__btn liked-event-card__btn--unlike"
                                                onClick={() => handleUnlikeEvent(event.id)}
                                                title="Quitar de 'Me Gusta'"
                                                disabled={unlikingEventId} // Prevent double click
                                            >
                                                <i className="bi bi-heartbreak-fill"></i>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="liked-events-empty">
                                <i className="bi bi-heart"></i>
                                {searchTerm ? (
                                    <span>No se encontraron eventos para "{searchTerm}".</span>
                                ) : (
                                    <>
                                        <span>Aún no le has dado 'Me Gusta' a ningún evento.</span>
                                        <Link to="/explorar" className="empty-state-action">
                                            ¡Explorar eventos!
                                        </Link>
                                    </>
                                )}
                            </div>
                        )}
                    </>
                )}

                {/* --- Attended Events with Friends Section (Conditional) --- */}
                {activeTab === 'attended' && (
                    <>
                       {filteredAttendedEvents.length > 0 ? (
                            <div className="attended-events-grid">
                                {filteredAttendedEvents.map(event => (
                                    <div key={event.id} className="attended-event-card">
                                        <img src={event.img} alt={event.nombre} className="attended-event-card__img" />
                                        <div className="attended-event-card__info">
                                            <span className="attended-event-card__title">{event.nombre}</span>
                                            <span className="attended-event-card__details">{event.fecha}</span>
                                            <span className="attended-event-card__details">{event.lugar}</span>
                                            {/* MODIFICADO: This component is now visible via CSS */}
                                            <FriendAvatars amigos={event.amigos} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                       ) : (
                          <div className="attended-events-empty">
                                <i className="bi bi-people-fill"></i>
                                {searchTerm ? (
                                    <span>No se encontraron eventos para "{searchTerm}".</span>
                                ) : (
                                    <span>No has registrado eventos a los que fuiste con amigos.</span>
                                )}
                          </div>
                       )}
                    </>
                )}

            </div>
        </div>
    );
}

export default Favoritos;