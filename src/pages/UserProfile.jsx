import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService'; // Import the new service

import CabeceraPerfil from '../components/perfil/CabeceraPerfil';
import BotonSeguir from '../components/ui/BotonSeguir';
import Esqueleto from '../components/ui/Esqueleto';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import '../css/paginas/perfil.css';
import { apiFetch, construirUrl } from '../services/api';
import { esGerente } from '../utils/roles';

function UserProfile() {
  const { showModal } = useContext(ModalContext);
  const { usuario: currentUser } = useAuth();
  const { username } = useParams(); // Cambiado de userId a username
  const navigate = useNavigate();

  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowPending, setIsFollowPending] = useState(false);

  // Load profile data from API
  useEffect(() => {
    const cargarPerfilUsuario = async () => {
      setIsLoading(true);
      setError(null);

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
          displayName: [userData.nombre, userData.apellido].filter(Boolean).join(' ') || userData.username,
          username: userData.username,
          profilePic: userData.fotoPerfil && userData.fotoPerfil.trim() !== '' && userData.fotoPerfil !== 'null'
            ? construirUrl(`/usuarios/${userData.id}/foto-perfil`)
            : undefined,
          stats: {
            followers: seguidores.toLocaleString(),
            following: siguiendo,
            checkIns: userData.cantidadEventosAsistidos || 0
          },
          favoritePlaces: [],
          pinnedActivity: [],
          recentActivity: [],
          // Gerente de un lugar (badge "Administrador"), según el array roles
          esGerente: esGerente(userData)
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

    setIsFollowPending(true);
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
    } finally {
      setIsFollowPending(false);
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
    return (
      <div className="ui-pagina perfil">
        <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando perfil…" />
      </div>
    );
  }
  if (error || !profileData) {
    return null; // El navigate ya habrá redirigido a 404
  }

  const isOwnProfile = currentUser && currentUser.id === profileData.id;
  const estadoSeguir = isFollowPending ? 'cargando' : isFollowing ? 'siguiendo' : 'seguir';

  return (
    <div className="ui-pagina perfil">
      <CabeceraPerfil
        nombre={profileData.displayName}
        username={profileData.username}
        foto={profileData.profilePic}
        esGerente={profileData.esGerente}
        estadisticas={{ seguidores: profileData.stats.followers, seguidos: profileData.stats.following, checkIns: profileData.stats.checkIns }}
        hrefSeguidores={`/perfil/${username}/seguidores`}
        hrefSeguidos={`/perfil/${username}/seguidos`}
        onCompartir={handleShareProfile}
        accion={
          !isOwnProfile && (
            <BotonSeguir
              estado={estadoSeguir}
              nombre={profileData.displayName}
              onSeguir={handleFollowToggle}
              onDejarDeSeguir={handleFollowToggle}
            />
          )
        }
      />

      {/* Área de contenido: ranura reservada para <PerfilBloqueado /> (la conecta `red-social-privacidad`; aquí no se monta). */}
      <section className="perfil-seccion" aria-labelledby="perfil-lugares">
        <SeccionCabecera id="perfil-lugares" titulo={`Lugares favoritos de ${profileData.displayName.split(' ')[0]}`} />
        <p className="perfil-vacio">Aún no tiene lugares favoritos.</p>
      </section>

      <section className="perfil-seccion" aria-labelledby="perfil-actividad">
        <SeccionCabecera id="perfil-actividad" titulo="Actividad" />
        <p className="perfil-vacio">Todavía no hay actividad para mostrar.</p>
      </section>
    </div>
  );
}

export default UserProfile;
