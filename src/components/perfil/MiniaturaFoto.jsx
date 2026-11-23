import { FototecaService } from '../../services/fototecaService'
import { fototecaTextos } from '../../utils/textos'
import '../../css/paginas/perfil.css'

/**
 * Miniatura cuadrada de una foto (`object-fit: cover`, carga diferida). El `alt` es la leyenda o "Foto n de total";
 * el botón abre el visor. La `src` es la ruta autorizada del servidor (nunca una URL directa del bucket).
 */
function MiniaturaFoto({ foto, indice, total, onAbrir }) {
  const descripcion = foto.leyenda || fototecaTextos.altSinLeyenda(indice + 1, total)
  return (
    <button type="button" className="perfil-fototeca__miniatura" aria-label={`Ver foto: ${descripcion}`} onClick={() => onAbrir(indice)}>
      <img src={FototecaService.urlFoto(foto)} alt={descripcion} loading="lazy" />
    </button>
  )
}

export default MiniaturaFoto
