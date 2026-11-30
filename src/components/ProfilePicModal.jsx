import { useState, useRef, useCallback, useContext, useId } from 'react';
import { createPortal } from 'react-dom';
import Cropper from 'react-easy-crop';
import { getCroppedImg, convertToJpg } from '../utils/imageUtils';
import { ModalContext } from '../context/ModalContext'; // Importar para usar showModal
import { useDialogo } from '../hooks/useDialogo';
import Boton from './ui/Boton';
import BotonCircular from './ui/BotonCircular';
import Icono from './ui/Icono';
import '../css/shell/modal.css';
import '../css/paginas/fotoPerfil.css';
import { TEXTOS } from '../utils/textos';

function ProfilePicModal({ isOpen, onClose, onSelect, predefinedPics = [] }) {
  const { showModal } = useContext(ModalContext);
  const idTitulo = useId();
  const dialogoRef = useDialogo(isOpen, onClose);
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
        showModal(TEXTOS.errorTitulo, 'Error al procesar la imagen. Probá con otra.', 'error');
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
      showModal(TEXTOS.errorTitulo, 'Error al recortar la imagen. Intentá de nuevo.', 'error');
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
      showModal(TEXTOS.errorTitulo, 'Error al seleccionar el avatar. Intentá de nuevo.', 'error');
    }
  };

  // Portal al body: el panel principal tiene backdrop-filter y contendría al fixed.
  return createPortal(
    <div className="ui-modal__fondo" onClick={onClose}>
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="ui-modal ui-modal--ancho ui-vidrio"
        onClick={(e) => e.stopPropagation()}
      >
        <BotonCircular etiqueta="Cerrar" icono="cerrar" tamanio="sm" className="ui-circular--plano ui-modal__cerrar" onClick={onClose} />

        {isCropping ? (
          <div className="foto-recorte">
            <h2 id={idTitulo} className="foto-titulo">Recortá tu foto de perfil</h2>

            <div className="foto-recorte__marco">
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

            <label className="foto-recorte__zoom">
              Zoom
              <input type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} />
            </label>

            <div className="ui-modal__acciones">
              <Boton variante="secundario" onClick={handleCropCancel}>Cancelar</Boton>
              <Boton variante="primario" onClick={handleCropConfirm}>Confirmar</Boton>
            </div>
          </div>
        ) : (
          <>
            <h2 id={idTitulo} className="foto-titulo">Elegí tu foto de perfil</h2>

            <div className="foto-cuerpo">
              <div className="foto-subida">
                <span className="foto-subida__icono"><Icono nombre="subir" /></span>
                <div>
                  <h3>Subí una foto</h3>
                  <p>Elegí un archivo .jpg o .png de tu dispositivo.</p>
                </div>
                <Boton variante="primario" onClick={handleUploadClick}>Seleccionar archivo</Boton>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  hidden
                  aria-label="Archivo de imagen"
                />
              </div>

              <div className="foto-galeria">
                <h3>O elegí una de la galería</h3>
                <ul className="foto-galeria__grilla">
                  {predefinedPics.map((pic) => (
                    <li key={pic.id}>
                      <button type="button" className="foto-galeria__opcion" onClick={() => handlePredefinedSelect(pic.url)}>
                        <img src={pic.url} alt={pic.alt} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

export default ProfilePicModal;
