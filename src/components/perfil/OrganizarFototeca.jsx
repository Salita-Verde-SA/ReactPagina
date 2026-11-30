import { useRef, useState } from 'react'
import { useReordenable } from '../../hooks/useReordenable'
import { FototecaService } from '../../services/fototecaService'
import { moverIndice } from '../../utils/reordenar'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import AsaArrastre from '../ui/AsaArrastre'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import HojaDialogo from '../ui/HojaDialogo'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.organizarHoja
const LEYENDA_MAXIMA = 140

/**
 * Hoja "Organizar fotos": una fila por foto con miniatura, leyenda editable, asa "⋮⋮" para reordenar (arrastrando o con
 * el teclado desde el asa) y eliminar con confirmación. Cada movimiento se anuncia en una región `aria-live`. La leyenda se guarda al salir del
 * campo y eliminar actúa al instante; el orden se guarda con "Guardar orden" (una sola petición con todos los ids).
 * `onCambio()` refresca la Fototeca del perfil.
 */
function OrganizarFototeca({ fotos, onCerrar, onCambio }) {
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const [lista, setLista] = useState(() => fotos.map((f) => ({ ...f })))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const reordenar = useReordenable({ cantidad: lista.length, alMover: (desde, hasta) => setLista((l) => moverIndice(l, desde, hasta)) })
  const guardadas = useRef(Object.fromEntries(fotos.map((f) => [f.id, f.leyenda ?? ''])))

  const editarLeyenda = (id, texto) => setLista((l) => l.map((f) => (f.id === id ? { ...f, leyenda: texto } : f)))

  const guardarLeyenda = async (foto) => {
    const nueva = (foto.leyenda ?? '').trim()
    if (nueva === (guardadas.current[foto.id] ?? '')) return
    try {
      await FototecaService.cambiarLeyenda(foto.id, nueva || null)
      guardadas.current[foto.id] = nueva
      setError(null)
      onCambio?.()
    } catch (e) {
      setError(textoDeError(e, T.errorLeyenda))
    }
  }

  const eliminar = async (foto, numero) => {
    const acepto = await confirmar({
      titulo: T.confirmarTitulo,
      mensaje: T.confirmarMensaje,
      textoConfirmar: T.confirmarAccion,
      destructivo: true,
    })
    if (!acepto) return
    try {
      await FototecaService.borrar(foto.id)
      setLista((l) => l.filter((f) => f.id !== foto.id))
      setError(null)
      reordenar.anunciar(`${T.eliminada} (${numero})`)
      avisar({ tipo: 'exito', texto: T.eliminada })
      onCambio?.()
    } catch (e) {
      setError(textoDeError(e, T.errorEliminar))
    }
  }

  const guardar = async () => {
    setGuardando(true)
    setError(null)
    try {
      await FototecaService.guardarOrden(lista.map((f) => f.id))
      avisar({ tipo: 'exito', texto: T.guardado })
      await onCambio?.()
      onCerrar()
    } catch (e) {
      setError(textoDeError(e, T.errorGuardar))
      setGuardando(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-organizar-fotos">
        <p className="perfil-organizar__ayuda">{T.ayuda}</p>
        {lista.length === 0 ? (
          <p className="perfil-organizar__ayuda">{T.sinFotos}</p>
        ) : (
          <ul className="perfil-organizar__lista">
            {lista.map((foto, i) => (
              <li key={foto.id} ref={reordenar.refFila(i)} className="perfil-organizar-fotos__fila" {...reordenar.estadoFila(i)}>
                <span className="perfil-organizar-fotos__miniatura" aria-hidden="true">
                  <img src={FototecaService.urlFoto(foto)} alt="" loading="lazy" />
                </span>
                <Campo
                  etiqueta={T.leyenda(i + 1)}
                  value={foto.leyenda ?? ''}
                  maxLength={LEYENDA_MAXIMA}
                  onChange={(e) => editarLeyenda(foto.id, e.target.value)}
                  onBlur={() => guardarLeyenda(foto)}
                  disabled={guardando}
                />
                <div className="perfil-organizar-fotos__acciones">
                  <AsaArrastre etiqueta={T.reordenar(i + 1)} disabled={guardando} {...reordenar.propsAsa(i)} />
                  <BotonCircular
                    etiqueta={T.eliminar(i + 1)}
                    icono="papelera"
                    tamanio="sm"
                    className="ui-circular--plano"
                    disabled={guardando}
                    onClick={() => eliminar(foto, i + 1)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <p role="status" aria-live="polite" className="solo-lectores">
          {reordenar.anuncio}
        </p>
        {error && <Alerta variante="error">{error}</Alerta>}
        <div className="perfil-organizar__acciones">
          <Boton variante="primario" onClick={guardar} disabled={guardando || lista.length === 0}>
            {guardando ? T.guardando : T.guardar}
          </Boton>
        </div>
      </div>
    </HojaDialogo>
  )
}

export default OrganizarFototeca
