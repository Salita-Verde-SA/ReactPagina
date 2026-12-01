import { useState } from 'react'
import { subirVideoLugar, borrarVideoLugar } from '../../services/lugaresService'
import { leerDuracionVideo, urlVideoLugar, validarVideoLocal } from '../../utils/video'
import { urlImagenLugar as urlImagen } from '../../utils/imagenes'
import { textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Boton from '../ui/Boton'
import CampoArchivo from '../ui/CampoArchivo'
import Spinner from '../ui/Spinner'

const AYUDA = 'MP4 o WebM, hasta 15 segundos y 15 MB. Sin sonido: se reproduce silenciado. Si podés, exportalo con "inicio rápido" (faststart) para que arranque antes.'

/**
 * Fila "Video del lugar" del panel del gerente: vista previa en círculo, selección con validación local
 * (tipo, peso y duración, sin llamar a la API si no cumple), "Subir video" y "Quitar video" con confirmación.
 */
function FilaVideoLugar({ lugar, onCambio }) {
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const [seleccion, setSeleccion] = useState(null) // { archivo, duracion }
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [claveInput, setClaveInput] = useState(0)

  const url = urlVideoLugar(lugar)
  const logo = urlImagen(lugar.logo)

  const alElegir = async (evento) => {
    const archivo = evento.target.files?.[0]
    setSeleccion(null)
    setError(null)
    if (!archivo) return
    const resultado = await validarVideoLocal(archivo, leerDuracionVideo)
    if (resultado.ok) setSeleccion({ archivo, duracion: resultado.duracion })
    else setError(resultado.mensaje)
  }

  const subir = async () => {
    if (!seleccion) return
    setOcupado(true)
    try {
      const actualizado = await subirVideoLugar(lugar.id, seleccion.archivo, seleccion.duracion)
      onCambio?.(actualizado)
      setSeleccion(null)
      setClaveInput((n) => n + 1)
      avisar({ tipo: 'exito', texto: 'Subimos el video del lugar.' })
    } catch (falla) {
      avisar({ tipo: 'error', texto: textoDeError(falla, 'No pudimos subir el video.') })
    } finally {
      setOcupado(false)
    }
  }

  const quitar = async () => {
    const acepto = await confirmar({
      titulo: `¿Quitar el video de ${lugar.nombre}?`,
      mensaje: 'Se borra el video y el círculo del inicio vuelve a mostrar solo la foto.',
      textoConfirmar: 'Quitar',
      destructivo: true,
    })
    if (!acepto) return
    setOcupado(true)
    try {
      await borrarVideoLugar(lugar.id)
      onCambio?.({ ...lugar, video: null })
      avisar({ tipo: 'exito', texto: 'Quitamos el video del lugar.' })
    } catch (falla) {
      avisar({ tipo: 'error', texto: textoDeError(falla, 'No pudimos quitar el video.') })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="ui-video-fila">
      <span className="ui-lugar__foto ui-video-fila__circulo">
        {logo && <img src={logo} alt="" />}
        {url && (
          <video className="ui-lugar__video ui-lugar__video--visible" src={url} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />
        )}
      </span>
      <div className="ui-video-fila__controles">
        <CampoArchivo
          key={claveInput}
          etiqueta="Video del lugar"
          icono="camara"
          textoAccion={url ? 'Reemplazar video' : 'Elegir video'}
          accept="video/mp4,video/webm"
          nombreArchivo={seleccion?.archivo.name}
          ayuda={AYUDA}
          error={error ?? undefined}
          onChange={alElegir}
          disabled={ocupado}
        />
        <div className="ui-video-fila__botones">
          <Boton onClick={subir} disabled={!seleccion || ocupado}>
            {ocupado ? <Spinner /> : 'Subir video'}
          </Boton>
          {lugar.video && (
            <Boton variante="secundario" onClick={quitar} disabled={ocupado}>
              Quitar video
            </Boton>
          )}
        </div>
      </div>
    </div>
  )
}

export default FilaVideoLugar
