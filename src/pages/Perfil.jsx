import React, { useState, useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../App';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService'; // Import the new service

import ProfilePicModal from '../components/ProfilePicModal.jsx';
import '../css/ProfileUser/ProfilePicModal.css';
import '../css/ProfileUser/Perfil.css';
import { construirUrl } from '../services/api';

// --- DATOS (LOS MISMOS QUE TENÍAS) ---
const favoritePlaces = [
  { img: '/img/Lugares/Wabi.jpg', alt: 'Wabi', label: 'Wabi', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Bodega Santa Ana', label: 'Bodega Santa Ana', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Teatro Mendoza', label: 'Teatro Mendoza', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Maldito Perro', label: 'Maldito Perro', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Brader', label: 'Brader', link: '#' },
];

const pinnedActivity = [
  { id: 1, img: '/img/Lugares/Wabi.jpg', title: 'Mi noche en Wabi', type: 'Reseña Destacada' },
  { id: 2, img: '/img/Lugares/Wabi.jpg', title: 'Imperdible: Teatro', type: 'Check-in Favorito' },
  { id: 3, img: '/img/Lugares/Wabi.jpg', title: 'Tragos con amigos', type: 'Recuerdo' },
];

const recentActivity = [
  { id: 1, img: '/img/Lugares/Wabi.jpg', title: 'Degustación', type: 'Check-in' },
  { id: 2, img: '/img/Lugares/Wabi.jpg', title: 'Concierto en vivo', type: 'Foto' },
  { id: 3, img: '/img/Lugares/Wabi.jpg', title: 'After office', type: 'Foto' },
  { id: 4, img: '/img/Lugares/Wabi.jpg', title: 'Noche en Wabi', type: 'Reseña' },
  { id: 5, img: '/img/Lugares/Wabi.jpg', title: 'Tarde de Teatro', type: 'Check-in' },
];

// 2. DATOS PARA LAS FOTOS PREDEFINIDAS DEL MODAL
const predefinedPics = [
  { id: 'p1', url: '/img/Avatars/Avatar 1.jpg', alt: 'Avatar 1' },
  { id: 'p2', url: '/img/Avatars/Avatar 2.jpg', alt: 'Avatar 2' },
  { id: 'p3', url: '/img/Avatars/Avatar 3.jpg', alt: 'Avatar 3' },
  { id: 'p4', url: '/img/Avatars/Avatar 4.jpg', alt: 'Avatar 4' },
  { id: 'p5', url: '/img/Avatars/Avatar 5.jpg', alt: 'Avatar 5' },
  { id: 'p6', url: '/img/Avatars/Avatar 6.jpg', alt: 'Avatar 6' },
  { id: 'p7', url: '/img/Avatars/Avatar 7.jpg', alt: 'Avatar 7' },
  { id: 'p8', url: '/img/Avatars/Avatar 8.jpg', alt: 'Avatar 8' },
  { id: 'p9', url: '/img/Avatars/Avatar 9.jpg', alt: 'Avatar 9' },
  { id: 'p10', url: '/img/Avatars/Avatar 10.jpg', alt: 'Avatar 10' },
  { id: 'p11', url: '/img/Avatars/Avatar 11.jpg', alt: 'Avatar 11' },
  { id: 'p12', url: '/img/Avatars/Avatar 12.jpg', alt: 'Avatar 12' },
];

// 3. CAMBIADO DE UserProfile a Perfil
function Perfil() {
  const { showModal } = useContext(ModalContext);
  const { usuario, actualizarUsername, actualizarFotoPerfil } = useAuth();
  
  // Inicializar con el username del usuario o valor por defecto
  const [displayName, setDisplayName] = useState(usuario?.username || 'Cargando...');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');

  // Updated stats state to use real data
  const [stats, setStats] = useState({
    followers: '0',
    following: 0,
    checkIns: 88 // Keep checkIns static for now or get from usuario.cantidadEventosAsistidos
  });

  const [profilePic, setProfilePic] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New states for followers/following data
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Load user stats (followers/following) from API
  useEffect(() => {
    const cargarEstadisticasUsuario = async () => {
      if (usuario && usuario.id) {
        try {
          setIsLoadingStats(true);
          
          // Get followers and following counts
          const { seguidores, siguiendo } = await UserService.contarSeguidoresYSeguidos(usuario.id);
          
          // Get checkIns from user data if available
          const checkIns = usuario.cantidadEventosAsistidos || 0;

          setStats({
            followers: seguidores.toLocaleString(), // Format with commas for large numbers
            following: siguiendo,
            checkIns: checkIns
          });
        } catch (error) {
          console.error('Error al cargar estadísticas:', error);
          showModal('Error', 'No se pudieron cargar las estadísticas del perfil.', 'error');
        } finally {
          setIsLoadingStats(false);
        }
      }
    };

    cargarEstadisticasUsuario();
  }, [usuario, showModal]);

  // Cargar foto de perfil del usuario
  useEffect(() => {
    if (usuario && usuario.id) {
      // Actualizar el displayName solo si es diferente
      if (usuario.username && usuario.username !== displayName) {
        setDisplayName(usuario.username);
      }
      
      // Cargar foto de perfil - Solo si tiene una foto válida
      if (usuario.fotoPerfil && usuario.fotoPerfil.trim() !== '' && usuario.fotoPerfil !== 'null') {
        const timestamp = Date.now();
        const fotoPerfil = construirUrl(`/usuarios/${usuario.id}/foto-perfil?t=${timestamp}`);
        
        // Verificar si la imagen existe antes de establecerla
        const img = new Image();
        img.onload = () => {
          setProfilePic(fotoPerfil);
        };
        img.onerror = () => {
          // Si falla, usar null para mostrar el icono
          setProfilePic(null);
        };
        img.src = fotoPerfil;
      } else {
        // Si no tiene foto válida, usar null para mostrar el icono
        setProfilePic(null);
      }
    }
  }, [usuario]);

  const toggleEditName = () => {
    if (!isEditingName) {
      setEditedName(displayName);
    }
    setIsEditingName(!isEditingName);
  };

  const handleSaveName = async () => {
    const newName = editedName.trim();
    if (newName === "") {
      showModal("Nombre Vacío", "El nombre de usuario no puede estar vacío.", "warning");
      return;
    }
    if (newName.length > 11) {
      showModal("Nombre Largo", "El nombre no puede tener más de 11 caracteres.", "warning");
      return;
    }
    
    // Usar la función del contexto en lugar de fetch directo
    const resultado = await actualizarUsername(newName);
    
    if (resultado.exito) {
      setDisplayName(newName);
      setIsEditingName(false);
      showModal("Nombre Actualizado", `Tu nombre de usuario ahora es ${newName}.`, "success");
    } else {
      showModal("Error", resultado.mensaje || "No se pudo actualizar el nombre de usuario.", "error");
    }
  };

  const handleShareProfile = () => {
    const profileURL = window.location.href;
    const profileTitle = document.title;

    if (navigator.share) {
      navigator.share({
        title: profileTitle,
        url: profileURL
      }).catch((error) => console.error('Error al compartir:', error));
    } else {
      navigator.clipboard.writeText(profileURL)
        .then(() => {
            // Reemplaza alert con showModal
            showModal('Enlace Copiado', '¡Enlace del perfil copiado al portapapeles!', 'info');
        })
        .catch(err => {
            console.error('Error al copiar:', err);
            // Opcional: Mostrar error con modal si falla la copia
            showModal('Error al Copiar', 'No se pudo copiar el enlace al portapapeles.', 'error');
        });
    }
  };

  // 5. NUEVOS MANEJADORES PARA EL MODAL
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  const handleSelectPic = async (selectedFile) => {
    try {
      handleCloseModal();
      
      // selectedFile ahora siempre es un File object (JPG)
      // Ya no necesitamos verificar si es URL local o archivo
      
      // Usar la función del contexto para subir
      const resultado = await actualizarFotoPerfil(selectedFile);
      
      if (resultado.exito) {
        const timestamp = Date.now();
        setProfilePic(construirUrl(`/usuarios/${usuario.id}/foto-perfil?t=${timestamp}`));
        showModal('Foto Actualizada', 'Tu foto de perfil ha sido cambiada exitosamente.', 'success');
      } else {
        throw new Error(resultado.mensaje);
      }
    } catch (error) {
      console.error('Error al actualizar foto:', error);
      showModal('Error', 'No se pudo actualizar la foto de perfil. Por favor, intenta de nuevo.', 'error');
    }
  };

  // Bandera robusta para detectar administrador (múltiples posibles campos)
  const esAdmin = Boolean(
    usuario?.admin ||
    usuario?.esAdmin ||
    usuario?.rol === 'ADMIN' ||
    usuario?.administradorId ||
    (Array.isArray(usuario?.roles) && usuario.roles.includes('ADMIN'))
  );

  return (
    <div className="profileLayout">

      {/* --- BARRA LATERAL (IZQUIERDA) --- */}
      <nav className="profileSidebar">
        <h5 className="sidebarTitle">
          <i className="bi bi-geo-alt-fill"></i> Tus Lugares Favoritos
        </h5>
        <div className="sidebarList">
          {favoritePlaces.map((lugar, index) => (
            <Link to={lugar.link} key={index} className="sidebarItem">
              <img src={lugar.img} alt={lugar.alt} className="sidebarItem__image" />
              <span className="sidebarItem__label">{lugar.label}</span>
            </Link>
          ))}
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

            {/* 6. AVATAR ACTUALIZADO CON onClick y src DINÁMICO */}
            <div className="profileAvatar" onClick={handleOpenModal}>
              {profilePic ? (
                <img
                  src={profilePic}
                  alt="Foto de perfil"
                  className="profileAvatar__image"
                />
              ) : (
                <div className="profileAvatar__placeholder">
                  <i className="bi bi-person-circle"></i>
                </div>
              )}
              <div className="profileAvatar__overlay">
                <i className="bi bi-pencil-square profileAvatar__icon"></i>
              </div>
            </div>

            <div className="profileInfo">
              {isEditingName ? (
                <div className="profileInfo__editForm">
                  <input
                    type="text"
                    className="editForm__input"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    maxLength="11"
                    autoFocus
                  />
                  <button className="editForm__button editForm__button--save" onClick={handleSaveName}>
                    Guardar
                  </button>
                  <button className="editForm__button editForm__button--cancel" onClick={toggleEditName}>
                    Cancelar
                  </button>
                </div>
              ) : (
                <div className="profileInfo__nameDisplay">
                  <h1 className="nameDisplay__name">{displayName}</h1>
                  <i
                    className="bi bi-pencil nameDisplay__editIcon"
                    onClick={toggleEditName}
                    title="Editar nombre"
                  ></i>
                  {/* NUEVO: Chip de Administrador */}
                  {esAdmin && (
                    <span className="admin-badge">
                      <i className="bi bi-shield-check-fill"></i> Administrador
                    </span>
                  )}
                </div>
              )}

              {/* Updated stats section with loading state and links */}
              <div className="profileStats">
                <Link to="/conexiones/seguidores" className="profileStats__item profileStats__item--link">
                  <strong>
                    {isLoadingStats ? '...' : stats.followers}
                  </strong> Seguidores
                </Link>
                <Link to="/conexiones/seguidos" className="profileStats__item profileStats__item--link">
                  <strong>
                    {isLoadingStats ? '...' : stats.following}
                  </strong> Siguiendo
                </Link>
                <span className="profileStats__item">
                  <strong>
                    {isLoadingStats ? '...' : stats.checkIns}
                  </strong> Check-ins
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
          <div className="pinned__grid">
            {pinnedActivity.map((activity) => (
              <article key={activity.id} className="pinnedCard">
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
        </section>

        {/* --- SECCIÓN: ACTIVIDAD RECIENTE (LISTA) --- */}
        <section className="profileActivity">
          <h2 className="sectionTitle">Actividad Reciente</h2>
          <div className="profileActivity__list">
            {recentActivity.map((activity) => (
              <article key={activity.id} className="activityListCard">
                <img src={activity.img} alt={activity.title} className="listCard__image" />
                <div className="listCard__info">
                  <h4 className="listCard__title">{activity.title}</h4>
                  <p className="listCard__type">{activity.type}</p>
                </div>
                <i className="bi bi-three-dots listCard__options"></i>
              </article>
            ))}
          </div>
        </section>

      </main>

      {/* 7. RENDERIZAR EL MODAL */}
      <ProfilePicModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSelect={handleSelectPic}
        predefinedPics={predefinedPics}
      />
    </div>
  );
}

// 8. CAMBIADO DE UserProfile a Perfil
export default Perfil;
