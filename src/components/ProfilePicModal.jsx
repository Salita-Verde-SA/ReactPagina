import React, { useRef } from 'react';
import '../css/ProfileUser/ProfilePicModal.css'; // Asumiendo que el CSS está en la misma carpeta
import { useAuth } from '../context/AuthContext'; // Asegúrate de que la ruta sea correcta

// predefinedPics SOLO se recibe como prop, no se declara aquí
function ProfilePicModal({ isOpen, onClose, onSelect, predefinedPics = [] }) {
  const fileInputRef = useRef(null);
  const { usuario } = useAuth(); // Obtiene el usuario del contexto

  if (!isOpen) {
    return null;
  }

  // Maneja el clic en el botón "Subir Foto"
  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  // Maneja la selección de un archivo
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // reader.result contiene la imagen como un Data URL (base64)
        onSelect(reader.result);
        onClose(); // Cierra el modal después de seleccionar
      };
      reader.readAsDataURL(file);
    }
  };

  // Maneja la selección de una imagen predefinida
  const handlePredefinedSelect = (picUrl) => {
    onSelect(picUrl);
    onClose(); // Cierra el modal después de seleccionar
  };

  // Maneja la subida de archivos personalizados
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('archivo', file);

    try {
      const response = await fetch(`http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil`, {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Error al subir la imagen');
      }

      onSelect(`http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil?t=${Date.now()}`);
      onClose();
    } catch (error) {
      console.error('Error al subir imagen:', error);
    }
  };

  return (
    // El fondo oscuro semitransparente
    <div className="modalOverlay" onClick={onClose}>

      {/* El contenido del modal */}
      <div className="modalContent" onClick={(e) => e.stopPropagation()}>

        <button className="modalCloseButton" onClick={onClose}>
          <i className="bi bi-x-lg"></i>
        </button>

        <h2 className="modalTitle">Elige tu foto de perfil</h2>

        <div className="modalBody">

          {/* --- LADO IZQUIERDO: SUBIR FOTO --- */}
          <div className="modalSection modalUploadSection">
            <i className="bi bi-upload uploadIcon"></i>
            <h3>Sube una foto</h3>
            <p>Elige un archivo .jpg o .png de tu dispositivo.</p>

            {/* Botón falso que activa el input real */}
            <button className="uploadButton" onClick={handleUploadClick}>
              Seleccionar archivo
            </button>

            {/* Input de archivo real, oculto */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/png, image/jpeg"
              style={{ display: 'none' }}
            />

            {/* Input para subir archivos personalizados */}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="upload-custom-pic"
            />
            <label htmlFor="upload-custom-pic" className="upload-button">
              Subir Imagen Personalizada
            </label>
          </div>

          {/* --- LADO DERECHO: SELECCIONAR PREDEFINIDA --- */}
          <div className="modalSection modalPredefinedSection">
            <h3>O elige una de la galería</h3>

            <div className="predefinedGrid">
              {/* Aquí se usa el predefinedPics que vino por props */}
              {predefinedPics.map((pic) => (
                <img
                  key={pic.id}
                  src={pic.url}
                  alt={pic.alt}
                  className="predefinedPic"
                  onClick={() => handlePredefinedSelect(pic.url)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePicModal;