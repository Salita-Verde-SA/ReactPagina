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

    // Function to handle removing a liked event
    const handleUnlikeEvent = (idToRemove) => {
        setLikedEvents(currentEvents => currentEvents.filter(event => event.id !== idToRemove));
        console.log(`Simulating unlike for event ID: ${idToRemove}`);
    };

    return (
        <div className="page-container"> {/* Outer container for positioning */}
            

            <div className="liked-events-container">

                {/* --- Liked Events Section --- */}
                <div className="liked-events-header">
                    <h1>Eventos que te Gustaron</h1>
                </div>

                {likedEvents.length > 0 ? (
                    <div className="liked-events-grid">
                        {likedEvents.map(event => (
                            <div key={event.id} className="liked-event-card">
                                <img src={event.img} alt={event.nombre} className="liked-event-card__img" />
                                <div className="liked-event-card__info">
                                    <span className="liked-event-card__title">{event.nombre}</span>
                                    <span className="liked-event-card__details">{event.fecha}</span>
                                    <span className="liked-event-card__details">{event.lugar}</span>
                                </div>
                                <div className="liked-event-card__actions">
                                    <button className="liked-event-card__btn liked-event-card__btn--details">Ver Detalles</button>
                                    <button
                                        className="liked-event-card__btn liked-event-card__btn--unlike"
                                        onClick={() => handleUnlikeEvent(event.id)}
                                        title="Quitar de 'Me Gusta'"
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
                        <span>Aún no le has dado 'Me Gusta' a ningún evento.</span>
                        <span>¡Explora y guarda los que te interesen!</span>
                    </div>
                )}

                {/* --- Attended Events with Friends Section --- */}
                <div className="attended-events-header">
                     {/* Added margin-top */}
                    <h1>Eventos Asistidos con Amigos</h1>
                </div>

                 {attendedEventsWithFriends.length > 0 ? (
                    <div className="attended-events-grid"> {/* Use the same grid class or a new one */}
                        {attendedEventsWithFriends.map(event => (
                            <div key={event.id} className="attended-event-card"> {/* Potentially a different card style */}
                                <img src={event.img} alt={event.nombre} className="attended-event-card__img" />
                                <div className="attended-event-card__info">
                                    <span className="attended-event-card__title">{event.nombre}</span>
                                    <span className="attended-event-card__details">{event.fecha}</span>
                                    <span className="attended-event-card__details">{event.lugar}</span>
                                     {/* Display Friend Avatars */}
                                    <FriendAvatars amigos={event.amigos} />
                                </div>
                                {/* No actions needed for past events, or add different ones like "View Memories" */}
                            </div>
                        ))}
                    </div>
                 ) : (
                     <div className="attended-events-empty">
                         <i className="bi bi-people-fill"></i>
                        <span>Parece que no has registrado eventos a los que fuiste con amigos.</span>
                    </div>
                 )}

            </div>
        </div>
    );
}

export default Favoritos;

