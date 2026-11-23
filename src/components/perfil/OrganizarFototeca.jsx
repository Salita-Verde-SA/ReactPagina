import { useEffect, useRef, useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { moverSeccion } from '../../utils/seccionesPerfil'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import HojaDialogo from '../ui/HojaDialogo'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.organizarHoja
const LEYENDA_MAXIMA = 140

/**
 * Hoja "Organizar fotos": una fila por foto con miniatura, leyenda editable, subir/bajar (sin arrastrar: sirve con
 * teclado, táctil y lector de pantalla) y eliminar con confirmación. El foco se conserva en el botón usado (si llega
 * al borde pasa al opuesto) y cada movimiento se anuncia en una región `aria-live`. La leyenda se guarda al salir del
 * campo y eliminar actúa al instante; el orden se guarda con "Guardar orden" (una sola petición con todos los ids).
 * `onCambio()` refresca la Fototeca del perfil.
 */
function OrganizarFototeca({ fotos, onCerrar, onCambio }) {
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const [lista, setLista] = useState(() => fotos.map((f) => ({ ...f })))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [anuncio, setAnuncio] = useState('')
  const [foco, setFoco] = useState(null)
  const guardadas = useRef(Object.fromEntries(fotos.map((f) => [f.id, f.leyenda ?? ''])))
  const botones = useRef({})

  // Tras mover, devuelve el foco al mismo botón; si quedó deshabilitado (borde), al opuesto de la misma fila.
  useEffect(() => {
    if (!foco) return
    const mismo = botones.current[`${foco.id}:${foco.sentido}`]
    const opuesto = botones.current[`${foco.id}:${foco.sentido === 'subir' ? 'bajar' : 'subir'}`]
    ;(mismo && !mismo.disabled ? mismo : opuesto)?.focus()
    setFoco(null)
  }, [foco, lista])

  const mover = (indice, delta, sentido) => {
    const id = lista[indice].id
    const nueva = moverSeccion(lista, indice, delta)
    setLista(nueva)
    setAnuncio(T.posicion(nueva.findIndex((f) => f.id === id) + 1, nueva.length))
    setFoco({ id, sentido })
  }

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
      setAnuncio(`${T.eliminada} (${numero})`)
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
              <li key={foto.id} className="perfil-organizar-fotos__fila">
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
                  <BotonCircular
                    ref={(el) => {
                      botones.current[`${foto.id}:subir`] = el
                    }}
                    etiqueta={T.subir(i + 1)}
                    icono="chevron"
                    tamanio="sm"
                    className="perfil-organizar__subir"
                    disabled={i === 0 || guardando}
                    onClick={() => mover(i, -1, 'subir')}
                  />
                  <BotonCircular
                    ref={(el) => {
                      botones.current[`${foto.id}:bajar`] = el
                    }}
                    etiqueta={T.bajar(i + 1)}
                    icono="chevron"
                    tamanio="sm"
                    className="perfil-organizar__bajar"
                    disabled={i === lista.length - 1 || guardando}
                    onClick={() => mover(i, 1, 'bajar')}
                  />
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
          {anuncio}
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
