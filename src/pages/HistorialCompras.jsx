import Proximamente from '../components/Proximamente';

function HistorialCompras() {
  return (
    <Proximamente
      titulo="Historial de compras"
      icono="ticket"
      texto="Acá vas a ver tus compras y entradas una vez que esté habilitado el pago."
      volverA="/configuracion"
      volverTexto="Volver a configuración"
    />
  );
}

export default HistorialCompras;
