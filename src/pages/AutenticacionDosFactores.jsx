import Proximamente from '../components/Proximamente';

function AutenticacionDosFactores() {
  return (
    <Proximamente
      titulo="Autenticación de dos factores"
      icono="escudo"
      texto="Vas a poder proteger tu cuenta con un segundo paso de verificación."
      fase=""
      volverA="/configuracion"
      volverTexto="Volver a Configuración"
    />
  );
}

export default AutenticacionDosFactores;
