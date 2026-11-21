import PaginaError from '../components/ui/PaginaError';
import { TEXTOS } from '../utils/textos';

/** 403: la persona está identificada pero no tiene permiso para esa zona. */
function Prohibido() {
  const { titulo, texto, accion } = TEXTOS.error403;
  return <PaginaError titulo={titulo} texto={texto} acciones={[{ texto: accion, to: '/' }]} />;
}

export default Prohibido;
