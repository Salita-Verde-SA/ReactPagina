import Proximamente from '../components/Proximamente';

function DispositivosConectados() {
  return (
    <Proximamente
      titulo="Dispositivos conectados"
      icono="telefono"
      texto="Vas a poder revisar y cerrar las sesiones abiertas de tu cuenta."
      fase=""
      volverA="/configuracion"
      volverTexto="Volver a Configuración"
    />
  );
}

export default DispositivosConectados;
