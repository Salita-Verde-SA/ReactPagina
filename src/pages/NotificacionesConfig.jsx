import Proximamente from '../components/Proximamente';

function NotificacionesConfig() {
  return (
    <Proximamente
      titulo="Preferencias de notificación"
      icono="campana"
      texto="Vas a poder elegir qué avisos querés recibir."
      volverA="/configuracion"
      volverTexto="Volver a configuración"
    />
  );
}

export default NotificacionesConfig;
