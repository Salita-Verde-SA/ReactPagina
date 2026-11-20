import React, { useState, useEffect, useContext } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ModalContext } from '../App';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService'; // Import the new service

import '../css/ProfileUser/Perfil.css'; // Este CSS ya tiene los estilos del admin-badge
import { apiFetch, construirUrl } from '../services/api';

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
  const { usuario: currentUser } = useAuth();
  const { username } = useParams(); // Cambiado de userId a username
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);

  // Load profile data from API
  useEffect(() => {
    const cargarPerfilUsuario = async () => {
      setIsLoading(true);
      setError(null);
      console.log(`Cargando perfil para username: ${username}`);

      try {
        // Try to get real user data from API by username
        const userData = await UserService.obtenerUsuarioPorUsername(username);
        
        // Get followers/following counts
        const { seguidores, siguiendo } = await UserService.contarSeguidoresYSeguidos(userData.id);
        
        // Check if current user follows this profile
        let siguiendoEstePerfil = false;
        if (currentUser && currentUser.id) {
          try {
            const response = await apiFetch(
              `/usuarios/${currentUser.id}/sigue-a/${userData.id}`,
              { credentials: 'include' }
            );
            siguiendoEstePerfil = await response.json();
          } catch (err) {
            console.error('Error checking follow status:', err);
          }
        }

        // Format the data for the component
        const formattedData = {
          id: userData.id,
          displayName: userData.username,
          profilePic: userData.fotoPerfil && userData.fotoPerfil.trim() !== '' && userData.fotoPerfil !== 'null'
            ? construirUrl(`/usuarios/${userData.id}/foto-perfil`)
            : 'https://i.pravatar.cc/150?img=32',
          stats: {
            followers: seguidores.toLocaleString(),
            following: siguiendo,
            checkIns: userData.cantidadEventosAsistidos || 0
          },
          favoritePlaces: [],
          pinnedActivity: [],
          recentActivity: [],
          // NUEVO: bandera admin derivada de varios posibles campos del backend
          admin: Boolean(
            userData.admin ||
            userData.esAdmin ||
            userData.rol === 'ADMIN' ||
            userData.administradorId ||
            (Array.isArray(userData.roles) && userData.roles.includes('ADMIN'))
          )
        };

        setProfileData(formattedData);
        setIsFollowing(siguiendoEstePerfil);
        setIsLoading(false);

      } catch (error) {
        console.error('Error loading user profile:', error);
        // Redirigir a 404 si no se encuentra el usuario
        navigate('/404', { replace: true });
      }
    };

    cargarPerfilUsuario();
  }, [username, currentUser, navigate]);

  // Updated follow/unfollow handler to use API
  const handleFollowToggle = async () => {
    if (!currentUser || !profileData) return;

    const action = isFollowing ? 'Dejar de seguir' : 'Seguir';
    console.log(`${action} a ${profileData.displayName}`);

    try {
      const endpoint = isFollowing ? 'dejar-seguir' : 'seguir';
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/${endpoint}/${profileData.id}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Error en la solicitud');

      // Update local state
      setIsFollowing(!isFollowing);
      
      // Update follower count
      setProfileData(prevData => ({
        ...prevData,
        stats: {
          ...prevData.stats,
          followers: isFollowing
            ? (parseInt(prevData.stats.followers.replace(',', ''), 10) - 1).toLocaleString()
            : (parseInt(prevData.stats.followers.replace(',', ''), 10) + 1).toLocaleString()
        }
      }));

      showModal(
        'Acción Realizada',
        `${isFollowing ? 'Has dejado de seguir' : 'Ahora sigues'} a ${profileData.displayName}.`,
        'success'
      );

    } catch (error) {
      console.error('Error in follow toggle:', error);
      showModal(
        'Error',
        `No se pudo ${action.toLowerCase()} a ${profileData.displayName}.`,
        'error'
      );
    }
  };

  // --- Manejador para Compartir (igual que en Perfil.jsx) ---
  const handleShareProfile = () => {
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
  if (error || !profileData) {
    return null; // El navigate ya habrá redirigido a 404
  }

  const isOwnProfile = currentUser && currentUser.id === profileData.id;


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
            <div className="profileAvatar" style={{ cursor: 'default' }}>
              {profileData.profilePic && profileData.profilePic !== 'https://i.pravatar.cc/150?img=32' ? (
                <img
                  src={profileData.profilePic}
                  alt={`Foto de ${profileData.displayName}`}
                  className="profileAvatar__image"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : (
                <div className="profileAvatar__placeholder">
                  <i className="bi bi-person-circle"></i>
                </div>
              )}
              <div className="profileAvatar__placeholder" style={{ display: 'none' }}>
                <i className="bi bi-person-circle"></i>
              </div>
            </div>

            <div className="profileInfo">
              {/* Nombre (sin edición) */}
              <div className="profileInfo__nameDisplay">
                <h1 className="nameDisplay__name">{profileData.displayName}</h1>
                {/* NUEVO: Chip de Administrador en perfil público */}
                {profileData.admin && (
                  <span className="admin-badge">
                    <i className="bi bi-shield-check-fill"></i> Administrador
                  </span>
                )}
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
                <Link to={`/perfil/${username}/seguidores`} className="profileStats__item profileStats__item--link">
                  <strong>{profileData.stats.followers}</strong> Seguidores
                </Link>
                <Link to={`/perfil/${username}/seguidos`} className="profileStats__item profileStats__item--link">
                  <strong>{profileData.stats.following}</strong> Siguiendo
                </Link>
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