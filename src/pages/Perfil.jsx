import React, { useState } from 'react';
import { Link } from 'react-router-dom'; // Importa Link si los elementos de la barra lateral son enlaces de React Router

// Asegúrate de importar los estilos CSS necesarios
import '../css/ProfileUser/perfil.css'; // Asumiendo que tienes este archivo
// Los CSS de Header y Footer probablemente se importan en tu layout principal (App.jsx o similar)
// import '../css/Header/header.css';
// import '../css/Footer/footer.css';

// Datos para la barra lateral (puedes obtenerlos de otro lugar si es necesario)
const lugaresFavoritos = [
  { img: '/img/Lugares/Wabi.jpg', alt: 'Wabi', label: 'Wabi', link: '#' },
  { img: '/img/Lugares/la trampa.jpg', alt: 'La Trampa', label: 'La Trampa', link: '#' },
  { img: '/img/Lugares/maldito perro.jpg', alt: 'Maldito Perro', label: 'Maldito Perro', link: '#' },
  { img: '/img/Lugares/Nikki Club.jpg', alt: 'Nikki', label: 'Nikki', link: '#' },
  { img: '/img/Lugares/brader.jpg', alt: 'Brader', label: 'Brader', link: '#' },
];

function Perfil() {
  // Estado para el nombre de usuario
  const [displayName, setDisplayName] = useState('VEGETTA777');
  // Estado para controlar si se está editando el nombre
  const [isEditingName, setIsEditingName] = useState(false);
  // Estado para guardar el valor del input mientras se edita
  const [editedName, setEditedName] = useState('');
  // Estado para el contador de seguidores (ejemplo)
  const [followerCount, setFollowerCount] = useState('2,450'); // Podría venir de una API

  // Función para mostrar/ocultar el campo de edición
  const toggleEditName = () => {
    if (!isEditingName) {
      // Al entrar en modo edición, inicializa el input con el nombre actual
      setEditedName(displayName);
    }
    setIsEditingName(!isEditingName);
  };

  // Función para guardar el nombre editado
  const handleSaveName = () => {
    const nuevoNombre = editedName.trim();

    // 1. Validación: No permitir guardar un nombre vacío
    if (nuevoNombre === "") {
      alert("El nombre de usuario no puede estar vacío.");
      return;
    }

    // 2. VALIDACIÓN: No permitir nombres mayores a 11 caracteres
    if (nuevoNombre.length > 11) {
      alert("El nombre no puede tener más de 11 caracteres.");
      return; // Detiene la ejecución si falla la validación
    }

    // Si pasa ambas validaciones, procede a guardar:
    setDisplayName(nuevoNombre); // Actualiza el nombre visible
    setIsEditingName(false); // Oculta el campo de edición
  };

  // Función para compartir el perfil
  const handleShareProfile = () => {
    const perfilURL = window.location.href; // Obtiene la URL actual del perfil
    const perfilTitulo = document.title; // Obtiene el título actual de la página

    // 1. Intentar usar la Web Share API (ideal para móvil)
    if (navigator.share) {
      navigator.share({
        title: perfilTitulo,
        url: perfilURL
      }).then(() => {
        console.log('Perfil compartido con éxito.');
      }).catch((error) => {
        console.error('Error al compartir:', error);
        // Podrías mostrar un mensaje de error al usuario si falla
      });

    } else {
      // 2. Opción de fallback: Copiar al portapapeles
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
    // No incluimos Header ni Footer aquí, asumimos que están en el Layout (App.jsx)
    <>
      {/* Contenido principal */}
      <div className="contenedor-principal-fondo">
        {/* Barra lateral izquierda */}
        <div className="barra-lateral-izquierda">
          <h5><i className="bi bi-box-arrow-left"> Tus lugares favoritos</i></h5>
          {lugaresFavoritos.map((lugar, index) => (
            <Link to={lugar.link} key={index} className="elemento-barra-lateral">
              <img src={lugar.img} alt={lugar.alt} />
              <span>{lugar.label}</span>
            </Link>
          ))}
        </div>

        {/* Contenedor del perfil */}
        <div className="contenedor-perfil">

          <button className="boton-compartir-perfil" onClick={handleShareProfile}>
            <i className="bi bi-share-fill"></i> Compartir
          </button>


          <div className="circulo-foto-perfil">
            <img src="/img/Perfiles/descarga (1).jpg" alt="Foto de perfil" className="foto-perfil" />
            <div className="cambiar-foto"> {/* Aquí podrías añadir lógica para cambiar la foto */}
              <div className="icono-lapiz">
                <i className="bi bi-pencil-square"></i>
              </div>
            </div>
          </div>

          <div className="Nombre-perfil-container">
            {isEditingName ? (
              // Campo de edición visible
              <div className="campo-nombre-usuario" id="campo-nombre-usuario">
                <input
                  type="text"
                  id="nombre-usuario-input"
                  placeholder="Nombre de usuario"
                  className="nombre-usuario-input-style"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)} // Actualiza el estado al escribir
                  maxLength="11" // Limita directamente en el input también
                />
                <button className="guardar-nombre-btn" onClick={handleSaveName}>Cambiar</button>
                 {/* Botón para cancelar edición */}
                 <button className="cancelar-nombre-btn" onClick={toggleEditName}>Cancelar</button>
              </div>
            ) : (
              // Nombre visible (con icono para editar)
              <div className="nombre-usu-display">
                <h1 onClick={toggleEditName} id="nombre-usuario-display">{displayName} </h1>
                {/* Podrías añadir un icono de lápiz aquí también si quieres */}
                <i className="bi bi-pencil" onClick={toggleEditName} style={{ cursor: 'pointer', marginLeft: '10px' }}></i>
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