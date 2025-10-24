import React, { useState } from 'react';
import { Link } from 'react-router-dom';

import '../css/ProfileUser/perfil.css';
const lugaresFavoritos = [
  { img: '/img/Lugares/Wabi.jpg', alt: 'Wabi', label: 'Wabi', link: '#' },
  { img: '/img/Lugares/la trampa.jpg', alt: 'La Trampa', label: 'La Trampa', link: '#' },
  { img: '/img/Lugares/maldito perro.jpg', alt: 'Maldito Perro', label: 'Maldito Perro', link: '#' },
  { img: '/img/Lugares/Nikki Club.jpg', alt: 'Nikki', label: 'Nikki', link: '#' },
  { img: '/img/Lugares/brader.jpg', alt: 'Brader', label: 'Brader', link: '#' },
];

function Perfil() {
  const [displayName, setDisplayName] = useState('VEGETTA777');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [followerCount, setFollowerCount] = useState('2,450');

  const toggleEditName = () => {
    if (!isEditingName) {
      setEditedName(displayName);
    }
    setIsEditingName(!isEditingName);
  };

  const handleSaveName = () => {
    const nuevoNombre = editedName.trim();

    if (nuevoNombre === "") {
      alert("El nombre de usuario no puede estar vacío.");
      return;
    }

    if (nuevoNombre.length > 11) {
      alert("El nombre no puede tener más de 11 caracteres.");
      return;
    }

    setDisplayName(nuevoNombre);
    setIsEditingName(false);
  };

  const handleShareProfile = () => {
    const perfilURL = window.location.href;
    const perfilTitulo = document.title;
    if (navigator.share) {
      navigator.share({
        title: perfilTitulo,
        url: perfilURL
      }).then(() => {
        console.log('Perfil compartido con éxito.');
      }).catch((error) => {
        console.error('Error al compartir:', error);
      });

    } else {
      navigator.clipboard.writeText(perfilURL)
        .then(() => {
          alert('¡Enlace del perfil copiado al portapapeles!');
        })
        .catch(err => {
          console.error('Error al copiar:', err);
          alert('No se pudo copiar el enlace automáticamente. URL: ' + perfilURL);
        });
    }
  };

  return (
    <>
      <div className="contenedor-principal-fondo">
        <div className="barra-lateral-izquierda">
          <h5><i className="bi bi-box-arrow-left"> Tus lugares favoritos</i></h5>
          {lugaresFavoritos.map((lugar, index) => (
            <Link to={lugar.link} key={index} className="elemento-barra-lateral">
              <img src={lugar.img} alt={lugar.alt} />
              <span>{lugar.label}</span>
            </Link>
          ))}
        </div>

        <div className="contenedor-perfil">
          <button className="boton-compartir-perfil" onClick={handleShareProfile}>
            <i className="bi bi-share-fill"></i> Compartir
          </button>

          <div className="circulo-foto-perfil">
            <img src="/img/Perfiles/descarga (1).jpg" alt="Foto de perfil" className="foto-perfil" />
            <div className="cambiar-foto">
              <div className="icono-lapiz">
                <i className="bi bi-pencil-square"></i>
              </div>
            </div>
          </div>

          <div className="Nombre-perfil-container">
              <div className="nombre-usu-display">
              <h1 id="nombre-usuario-display">{displayName}</h1>
                <i className="bi bi-pencil" id='PenEdit' onClick={toggleEditName} style={{ cursor: 'pointer', marginLeft: '10px' }}></i>
              </div>

            {isEditingName && (
              <div className="campo-nombre-usuario" id="campo-nombre-usuario">
                <input
                  type="text"
                  id="nombre-usuario-input"
                  placeholder="Nombre de usuario"
                  className="nombre-usuario-input-style"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  maxLength="11"
                />
                <button className="guardar-nombre-btn" onClick={handleSaveName}>Cambiar</button>
                <button className="cancelar-nombre-btn" onClick={toggleEditName}>Cancelar</button>
        </div>
            )}
      </div>
          <span id="contador-seguidores">{followerCount} Seguidores</span>
        </div>
      </div>
    </>
  );
}

export default Perfil;