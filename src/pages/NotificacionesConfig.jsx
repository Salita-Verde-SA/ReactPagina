import Proximamente from '../components/Proximamente';

function NotificacionesConfig() {
  return (
    <Proximamente
      titulo="Preferencias de notificación"
      icono="campana"
      texto="Vas a poder elegir qué avisos querés recibir."
      fase="Fase 8"
      volverA="/configuracion"
      volverTexto="Volver a Configuración"
    />
  );
}

export default NotificacionesConfig;
