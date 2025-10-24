import React, { useState } from 'react';
import { Link } from 'react-router-dom';

import '../css/ProfileUser/Perfil.css'; 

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

function UserProfile() {
  const [displayName, setDisplayName] = useState('VEGETTA777');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  
  const [stats, setStats] = useState({
    followers: '2,450',
    following: 312,
    checkIns: 88
  });

  const toggleEditName = () => {
    if (!isEditingName) {
      setEditedName(displayName); 
    }
    setIsEditingName(!isEditingName);
  };

  const handleSaveName = () => {
    const newName = editedName.trim();
    if (newName === "") {
      alert("El nombre de usuario no puede estar vacío.");
      return;
    }
    if (newName.length > 11) {
      alert("El nombre no puede tener más de 11 caracteres.");
      return;
    }
    setDisplayName(newName);
    setIsEditingName(false);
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
        .then(() => alert('¡Enlace del perfil copiado al portapapeles!'))
        .catch(err => console.error('Error al copiar:', err));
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

          <div className="profileHeader__content"> {/* Nuevo contenedor para alinear */}
            <div className="profileAvatar">
              <img src="/img/Perfiles/descarga (1).jpg" alt="Foto de perfil" className="profileAvatar__image" />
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
    </div>
  );
}

export default UserProfile;