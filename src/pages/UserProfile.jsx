import React, { useState, useEffect, useContext } from 'react';
// Importa useParams para obtener el ID del usuario de la URL
import { Link, useParams } from 'react-router-dom';
import { ModalContext } from '../App'; // Para modales de confirmación/error
import { useAuth } from '../context/AuthContext'; // Para saber quién es el usuario actual

// Reutilizamos el CSS de Perfil.css por ahora
import '../css/ProfileUser/Perfil.css';

// --- DATOS MOCK (Simulados para diferentes usuarios) ---
const mockUserData = {
  user1: {
    id: 'user1',
    displayName: 'Micaela Suarez',
    profilePic: 'https://i.pravatar.cc/150?img=32',
    stats: { followers: '1,230', following: 150, checkIns: 45 },
    favoritePlaces: [
        { img: '/img/Lugares/Wabi.jpg', alt: 'Wabi', label: 'Wabi', link: '#' },
        // ... más lugares si quieres
    ],
    pinnedActivity: [
       { id: 101, img: '/img/img-eventos/image 15.png', title: 'Noche increíble!', type: 'Reseña Destacada' },
       // ... más actividad fijada
    ],
    recentActivity: [
        { id: 201, img: '/img/img-eventos/fiesta.jpg', title: 'Fiesta Bresh', type: 'Check-in' },
        // ... más actividad reciente
    ],
  },
  user2: {
    id: 'user2',
    displayName: 'Juan Perez',
    profilePic: 'https://i.pravatar.cc/150?img=12',
    stats: { followers: '850', following: 210, checkIns: 60 },
     favoritePlaces: [
        { img: '/img/Lugares/Wabi.jpg', alt: 'Maldito Perro', label: 'Maldito Perro', link: '#' },
    ],
     pinnedActivity: [],
     recentActivity: [
         { id: 301, img: '/img/img-eventos/image 1.png', title: 'Concierto', type: 'Foto' },
    ],
  },
  // Añade más usuarios mock si es necesario
};
// --- FIN DATOS MOCK ---


function UserProfile() {
  const { showModal } = useContext(ModalContext);
  const { usuario: currentUser } = useAuth(); // Usuario que está viendo el perfil
  const { userId } = useParams(); // Obtiene el ID del usuario de la URL

  // Estado para los datos del perfil que se está viendo
  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Estado para saber si el usuario actual sigue a este perfil
  const [isFollowing, setIsFollowing] = useState(false); // Simulación inicial

  // --- Carga de datos del perfil ---
  useEffect(() => {
    setIsLoading(true);
    setError(null);
    console.log(`Cargando perfil para userId: ${userId}`);

    // --- SIMULACIÓN DE FETCH ---
    // En una app real, harías una llamada a tu API aquí:
    // fetch(`/api/users/${userId}`)
    //   .then(response => response.json())
    //   .then(data => {
    //      setProfileData(data);
    //      // Aquí también determinarías si currentUser sigue a 'data'
    //      // setIsFollowing(checkIfFollowing(currentUser.id, data.id));
    //      setIsLoading(false);
    //   })
    //   .catch(err => { setError('Error al cargar el perfil.'); setIsLoading(false); });

    // Simulación con datos mock:
    const foundUser = mockUserData[userId];
    if (foundUser) {
        setTimeout(() => { // Simula demora de red
            setProfileData(foundUser);
             // Simulación: sigues a 'user1' pero no a 'user2'
            setIsFollowing(userId === 'user1');
            setIsLoading(false);
        }, 500);
    } else {
        setError('Usuario no encontrado.');
        setIsLoading(false);
    }
    // --- FIN SIMULACIÓN ---

  }, [userId]); // Se ejecuta cada vez que cambia el userId en la URL


  // --- Manejador para el botón Seguir/Dejar de Seguir ---
  const handleFollowToggle = () => {
    const action = isFollowing ? 'Dejar de seguir' : 'Seguir';
    console.log(`${action} a ${profileData?.displayName}`);

    // --- SIMULACIÓN DE LLAMADA API ---
    // fetch(`/api/users/${currentUser.id}/follow/${userId}`, { method: isFollowing ? 'DELETE' : 'POST' })
    //   .then(response => { if (!response.ok) throw new Error(); return response.json(); })
    //   .then(() => {
    //      setIsFollowing(!isFollowing);
    //      showModal('Éxito', `${action} a ${profileData?.displayName} realizado.`, 'success');
    //      // Actualizar contador de seguidores/siguiendo si es necesario
    //   })
    //   .catch(() => showModal('Error', `No se pudo ${action.toLowerCase()} a ${profileData?.displayName}.`, 'error'));

    // Simulación local:
    setIsFollowing(!isFollowing);
    showModal(
        'Acción Realizada',
        `Ahora ${isFollowing ? 'has dejado de seguir' : 'estás siguiendo'} a ${profileData?.displayName}. (Simulación)`,
        'info'
    );
     // Simular actualización de contador de seguidores (si aplica)
     if (profileData) {
       setProfileData(prevData => ({
         ...prevData,
         stats: {
           ...prevData.stats,
           followers: isFollowing
             ? (parseInt(prevData.stats.followers.replace(',', ''), 10) - 1).toLocaleString()
             : (parseInt(prevData.stats.followers.replace(',', ''), 10) + 1).toLocaleString()
         }
       }));
     }
    // --- FIN SIMULACIÓN ---
  };

  // --- Manejador para Compartir (igual que en Perfil.jsx) ---
   const handleShareProfile = () => {
     // ... (mismo código que en Perfil.jsx)
      const profileURL = window.location.href;
      const profileTitle = profileData ? `Perfil de ${profileData.displayName}` : document.title;

      if (navigator.share) {
        navigator.share({ title: profileTitle, url: profileURL })
         .catch((error) => console.error('Error al compartir:', error));
      } else {
        navigator.clipboard.writeText(profileURL)
          .then(() => showModal('Enlace Copiado', '¡Enlace del perfil copiado al portapapeles!', 'info'))
          .catch(err => {
              console.error('Error al copiar:', err);
              showModal('Error al Copiar', 'No se pudo copiar el enlace al portapapeles.', 'error');
          });
      }
   };

  // --- Renderizado Condicional ---
  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '50px' }}>Cargando perfil...</div>;
  }
  if (error) {
    return <div style={{ textAlign: 'center', padding: '50px', color: 'red' }}>{error}</div>;
  }
  if (!profileData) {
      return <div style={{ textAlign: 'center', padding: '50px' }}>Perfil no encontrado.</div>; // Estado por si acaso
  }

  // No mostrar botón de seguir en tu propio perfil
  const isOwnProfile = currentUser && currentUser.id === userId;


  return (
    <div className="profileLayout">

      {/* --- BARRA LATERAL (IZQUIERDA) --- */}
      <nav className="profileSidebar">
        <h5 className="sidebarTitle">
          <i className="bi bi-geo-alt-fill"></i> Lugares Favoritos de {profileData.displayName.split(' ')[0]} {/* Solo primer nombre */}
        </h5>
        <div className="sidebarList">
          {profileData.favoritePlaces.length > 0 ? (
            profileData.favoritePlaces.map((lugar, index) => (
              <Link to={lugar.link} key={index} className="sidebarItem">
                <img src={lugar.img} alt={lugar.alt} className="sidebarItem__image" />
                <span className="sidebarItem__label">{lugar.label}</span>
              </Link>
            ))
          ) : (
            <p style={{ padding: '10px', fontSize: '0.9em', color: 'var(--color-secondary-text)'}}>Aún no tiene lugares favoritos.</p>
          )}
        </div>
      </nav>

      {/* --- CONTENIDO PRINCIPAL (DERECHA) --- */}
      <main className="profileContent">

        {/* --- ENCABEZADO DEL PERFIL --- */}
        <div className="profileHeader">
          <button className="profileShareButton" onClick={handleShareProfile}>
            <i className="bi bi-share-fill"></i> Compartir
          </button>

          <div className="profileHeader__content">

            {/* Avatar (sin funcionalidad de cambio) */}
            <div className="profileAvatar" style={{ cursor: 'default' }}> {/* Quitado onClick */}
              <img
                src={profileData.profilePic} // Usa la foto del perfil cargado
                alt={`Foto de ${profileData.displayName}`}
                className="profileAvatar__image"
              />
              {/* Sin overlay de edición */}
            </div>

            <div className="profileInfo">
              {/* Nombre (sin edición) */}
              <div className="profileInfo__nameDisplay">
                 <h1 className="nameDisplay__name">{profileData.displayName}</h1>
                 {/* Sin ícono de lápiz */}
              </div>

               {/* Botón Seguir/Dejar de Seguir */}
              {!isOwnProfile && ( // No mostrar en tu propio perfil
                <button
                    onClick={handleFollowToggle}
                    // Estilos rápidos - puedes moverlos a CSS
                    style={{
                        padding: '10px 20px',
                        borderRadius: '50px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.9rem',
                        marginTop: '10px',
                        backgroundColor: isFollowing ? '#555' : 'var(--color-accent)',
                        color: isFollowing ? '#fff' : 'var(--color-background, #121212)',
                        transition: 'all 0.3s ease'
                    }}
                >
                    {isFollowing ? (
                      <><i className="bi bi-person-check-fill"></i> Siguiendo</>
                    ) : (
                      <><i className="bi bi-person-plus-fill"></i> Seguir</>
                    )}
                </button>
              )}


              {/* Estadísticas */}
              <div className="profileStats">
                <span className="profileStats__item">
                  <strong>{profileData.stats.followers}</strong> Seguidores
                </span>
                <span className="profileStats__item">
                  <strong>{profileData.stats.following}</strong> Siguiendo
                </span>
                <span className="profileStats__item">
                  <strong>{profileData.stats.checkIns}</strong> Check-ins
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* --- SECCIÓN: ACTIVIDAD FIJADA (GRID) --- */}
        <section className="profilePinned">
          <h2 className="sectionTitle">
            <i className="bi bi-pin-angle-fill"></i> Actividad Fijada
          </h2>
          {profileData.pinnedActivity.length > 0 ? (
            <div className="pinned__grid">
                {profileData.pinnedActivity.map((activity) => (
                  <article key={activity.id} className="pinnedCard">
                    {/* ... (renderizado igual que en Perfil.jsx) ... */}
                    <div className="pinnedCard__imageContainer">
                       <img src={activity.img} alt={activity.title} className="pinnedCard__image" />
                    </div>
                     <div className="pinnedCard__info">
                       <h4 className="pinnedCard__title">{activity.title}</h4>
                       <p className="pinnedCard__type">{activity.type}</p>
                     </div>
                  </article>
                ))}
            </div>
           ) : (
             <p style={{ padding: '10px 0', color: 'var(--color-secondary-text)'}}>No tiene actividad fijada.</p>
           )}
        </section>

        {/* --- SECCIÓN: ACTIVIDAD RECIENTE (LISTA) --- */}
        <section className="profileActivity">
          <h2 className="sectionTitle">Actividad Reciente</h2>
          {profileData.recentActivity.length > 0 ? (
            <div className="profileActivity__list">
                {profileData.recentActivity.map((activity) => (
                  <article key={activity.id} className="activityListCard">
                    {/* ... (renderizado igual que en Perfil.jsx) ... */}
                    <img src={activity.img} alt={activity.title} className="listCard__image" />
                     <div className="listCard__info">
                       <h4 className="listCard__title">{activity.title}</h4>
                       <p className="listCard__type">{activity.type}</p>
                     </div>
                     {/* Podrías quitar los 3 puntos si no hay acciones */}
                     {/* <i className="bi bi-three-dots listCard__options"></i> */}
                  </article>
                ))}
            </div>
          ) : (
            <p style={{ padding: '10px 0', color: 'var(--color-secondary-text)'}}>No tiene actividad reciente.</p>
          )}
        </section>

      </main>

      {/* Sin modal de foto de perfil aquí */}
    </div>
  );
}

export default UserProfile;