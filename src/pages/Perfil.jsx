import React, { useState, useContext, useEffect } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import { ModalContext } from '../App'; // Importa el contexto
import { useAuth } from '../context/AuthContext'; // Importar contexto de autenticación

// 1. IMPORTAR EL NUEVO MODAL Y SU CSS (RUTA CORREGIDA)
import ProfilePicModal from '../components/ProfilePicModal.jsx'; // <-- RUTA CORREGIDA AQUÍ
import '../css/ProfileUser/ProfilePicModal.css';

import '../css/ProfileUser/Perfil.css';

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
  const { usuario } = useAuth(); // Obtener usuario del contexto
  
  // Inicializar con el username del usuario o valor por defecto
  const [displayName, setDisplayName] = useState(usuario?.username || 'Cargando...');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');

  const [stats, setStats] = useState({
    followers: '2,450',
    following: 312,
    checkIns: 88
  });

  // 4. NUEVOS ESTADOS PARA EL MODAL Y LA FOTO DE PERFIL
  const [profilePic, setProfilePic] = useState(
    usuario?.fotoPerfil 
      ? `http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil`
      : '/img/Perfiles/descarga (1).jpg'
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Cargar foto de perfil del usuario
  useEffect(() => {
    if (usuario && usuario.id) {
      // Actualizar el displayName solo si es diferente
      if (usuario.username && usuario.username !== displayName) {
        setDisplayName(usuario.username);
      }
      
      // Cargar foto de perfil
      if (usuario.fotoPerfil) {
        const newPicUrl = `http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil?t=${Date.now()}`;
        setProfilePic(newPicUrl);
      }
    }
  }, [usuario]); // Removido displayName de las dependencias para evitar loops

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
    
    try {
      const response = await fetch(`http://localhost:8090/api/usuarios/${usuario.id}/username`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ username: newName })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      setDisplayName(newName);
      setIsEditingName(false);
      showModal("Nombre Actualizado", `Tu nombre de usuario ahora es ${newName}.`, "success");
    } catch (error) {
      showModal("Error", error.message || "No se pudo actualizar el nombre de usuario.", "error");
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

  const handleSelectPic = async (newPicUrl) => {
    // Si es una URL de foto predefinida, descargarla y subirla
    try {
      const response = await fetch(newPicUrl);
      const blob = await response.blob();
      const file = new File([blob], "profile.jpg", { type: "image/jpeg" });
      
      const formData = new FormData();
      formData.append('archivo', file);
      
      const uploadResponse = await fetch(`http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!uploadResponse.ok) {
        throw new Error('Error al subir la imagen');
      }

      setProfilePic(`http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil?t=${Date.now()}`);
      showModal('Foto Actualizada', 'Tu foto de perfil ha sido cambiada.', 'success');
    } catch (error) {
      showModal('Error', 'No se pudo actualizar la foto de perfil.', 'error');
    }
  };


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
              <img
                src={profilePic} // Usar el estado profilePic
                alt="Foto de perfil"
                className="profileAvatar__image"
              />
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
                </div>
              )}

              <div className="profileStats">
                <span className="profileStats__item">
                  <strong>{stats.followers}</strong> Seguidores
                </span>
                <span className="profileStats__item">
                  <strong>{stats.following}</strong> Siguiendo
                </span>
                <span className="profileStats__item">
                  <strong>{stats.checkIns}</strong> Check-ins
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