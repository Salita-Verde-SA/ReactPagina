import Proximamente from '../components/Proximamente';

function EditarFormasPago() {
  return (
    <Proximamente
      titulo="Formas de pago"
      icono="etiqueta"
      texto="Vas a poder administrar tus medios de pago cuando se habilite la compra de entradas."
      fase="Fase 4"
      volverA="/configuracion"
      volverTexto="Volver a Configuración"
    />
  );
}

export default EditarFormasPago;
