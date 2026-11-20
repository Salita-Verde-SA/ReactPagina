import React, { useState, useRef, useCallback, useContext } from 'react';
import Cropper from 'react-easy-crop';
import { getCroppedImg, convertToJpg } from '../utils/imageUtils';
import { ModalContext } from '../context/ModalContext'; // Importar para usar showModal
import '../css/ProfileUser/ProfilePicModal.css';

function ProfilePicModal({ isOpen, onClose, onSelect, predefinedPics = [] }) {
  const { showModal } = useContext(ModalContext);
  const fileInputRef = useRef(null);

  const [imageSrc, setImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropping, setIsCropping] = useState(false);

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  if (!isOpen) {
    return null;
  }

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      try {
        const jpgFile = await convertToJpg(file);
        
        const reader = new FileReader();
        reader.onloadend = () => {
          setImageSrc(reader.result);
          setIsCropping(true);
        };
        reader.readAsDataURL(jpgFile);
      } catch (error) {
        console.error('Error al procesar la imagen:', error);
        showModal('Error', 'Error al procesar la imagen. Por favor, intenta con otra.', 'error');
      }
    }
  };

  const handleCropConfirm = async () => {
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const croppedFile = new File([croppedBlob], 'profile.jpg', { type: 'image/jpeg' });
      
      setIsCropping(false);
      setImageSrc(null);
      onSelect(croppedFile);
      onClose();
    } catch (error) {
      console.error('Error al recortar la imagen:', error);
      showModal('Error', 'Error al recortar la imagen. Por favor, intenta de nuevo.', 'error');
    }
  };

  const handleCropCancel = () => {
    setIsCropping(false);
    setImageSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const handlePredefinedSelect = async (picUrl) => {
    try {
      const response = await fetch(picUrl);
      const blob = await response.blob();
      const file = new File([blob], 'avatar.jpg', { type: blob.type });
      
      const jpgFile = await convertToJpg(file);
      
      onSelect(jpgFile);
      onClose();
    } catch (error) {
      console.error('Error al procesar avatar:', error);
      showModal('Error', 'Error al seleccionar el avatar. Por favor, intenta de nuevo.', 'error');
    }
  };

  return (
    <div className="modalOverlay" onClick={onClose}>
      <div className="modalContent" onClick={(e) => e.stopPropagation()}>
        <button className="modalCloseButton" onClick={onClose}>
          <i className="bi bi-x-lg"></i>
        </button>

        {isCropping ? (
          <div className="cropperContainer">
            <h2 className="modalTitle">Recorta tu foto de perfil</h2>
            
            <div className="cropperWrapper">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            <div className="cropperControls">
              <label>
                Zoom:
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="zoomSlider"
                />
              </label>
            </div>

            <div className="cropperActions">
              <button onClick={handleCropConfirm} className="uploadButton">
                Confirmar
              </button>
              <button onClick={handleCropCancel} className="cancelButton">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="modalTitle">Elige tu foto de perfil</h2>

            <div className="modalBody">
              <div className="modalSection modalUploadSection">
                <i className="bi bi-upload uploadIcon"></i>
                <h3>Sube una foto</h3>
                <p>Elige un archivo .jpg o .png de tu dispositivo.</p>

                <button className="uploadButton" onClick={handleUploadClick}>
                  Seleccionar archivo
                </button>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  style={{ display: 'none' }}
                />
              </div>

              <div className="modalSection modalPredefinedSection">
                <h3>O elige una de la galería</h3>

                <div className="predefinedGrid">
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
          </>
        )}
      </div>
    </div>
  );
}

export default ProfilePicModal;