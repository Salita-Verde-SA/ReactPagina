import { useEffect, useRef, useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.album
/** Tarjetas que se dibujan por pila: la portada y las que asoman o se abren en abanico. */
const MAX_TARJETAS = 4

/**
 * Álbum de la Fototeca: una pila de tarjetas con la portada al frente. Con puntero encima, con foco de teclado o
 * tras el primer toque (táctil) la pila se abre en abanico 3D y la portada muestra un chip de vidrio con el título;
 * un clic, Enter o el segundo toque llaman a `onAbrir(indice)` (el padre abre el visor con las fotos del álbum).
 * Con movimiento reducido el CSS solo desplaza y atenúa. El título (opcional) va debajo; la dueña (`propia`) lo
 * edita en el lugar con el lápiz (`onTitular(indice, texto)`, Enter guarda, Escape cancela); sin título ve
 * "Álbum n" atenuado y las demás personas no ven nada.
 */
function AlbumFototeca({ album, propia = false, onAbrir, onTitular }) {
  const { indice, titulo, fotos } = album
  const nombre = titulo || T.nombreSinTitulo(indice + 1)
  const [hover, setHover] = useState(false)
  const [foco, setFoco] = useState(false)
  const [tocado, setTocado] = useState(false)
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [volverFoco, setVolverFoco] = useState(false)
  const tipo = useRef('mouse')
  const abiertoAlPulsar = useRef(false)
  const lapiz = useRef(null)
  const abierto = hover || foco || tocado

  useEffect(() => {
    if (!editando && volverFoco) {
      lapiz.current?.focus()
      setVolverFoco(false)
    }
  }, [editando, volverFoco])

  const alPulsar = (e) => {
    tipo.current = e.pointerType || 'mouse'
    abiertoAlPulsar.current = abierto
  }
  const alClic = () => {
    // El primer toque solo abre el abanico: el visor se abre con el segundo.
    if (tipo.current === 'touch' && !abiertoAlPulsar.current) {
      setTocado(true)
      return
    }
    tipo.current = 'teclado'
    onAbrir(indice)
  }
  const alEnfocar = () => {
    if (tipo.current !== 'touch') setFoco(true)
  }
  const alDesenfocar = () => {
    setFoco(false)
    setTocado(false)
  }

  const abrirEdicion = () => {
    setValor(titulo ?? '')
    setError('')
    setEditando(true)
  }
  const cerrar = () => {
    setEditando(false)
    setVolverFoco(true)
  }
  const guardar = async (evento) => {
    evento?.preventDefault()
    const nuevo = valor.trim()
    if (nuevo === (titulo ?? '')) {
      cerrar()
      return
    }
    setGuardando(true)
    try {
      await onTitular(indice, nuevo)
      setError('')
      cerrar()
    } catch (e) {
      setError(textoDeError(e, T.errorGuardar))
    } finally {
      setGuardando(false)
    }
  }
  const alTeclear = (evento) => {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      cerrar()
    }
  }

  const tarjetas = fotos.slice(0, MAX_TARJETAS)
  const mostrarTitulo = propia || Boolean(titulo)

  return (
    <div className="perfil-album" data-abierto={abierto ? 'true' : 'false'}>
      <button
        type="button"
        className="perfil-album__pila"
        aria-label={T.abrir(nombre, fotos.length)}
        onPointerDown={alPulsar}
        onClick={alClic}
        onPointerEnter={(e) => e.pointerType !== 'touch' && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={alEnfocar}
        onBlur={alDesenfocar}
      >
        {tarjetas.map((foto, i) => (
          <span key={foto.id} className="perfil-album__tarjeta" style={{ '--i': i, '--n': tarjetas.length }}>
            <img
              src={FototecaService.urlFoto(foto)}
              alt={foto.leyenda || fototecaTextos.altSinLeyenda(i + 1, fotos.length)}
              loading="lazy"
            />
          </span>
        ))}
        {titulo && (
          <span className="perfil-album__chip" aria-hidden="true">
            {titulo}
          </span>
        )}
      </button>
      {propia && editando ? (
        <form className="perfil-album__edicion" onSubmit={guardar} onKeyDown={alTeclear}>
          <Campo
            etiqueta={T.campo}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            maxLength={T.maximoTitulo}
            error={error}
            disabled={guardando}
            autoFocus
          />
          <BotonCircular etiqueta={T.guardar} icono="check" tamanio="sm" type="submit" disabled={guardando} />
          <BotonCircular etiqueta={T.cancelar} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={cerrar} disabled={guardando} />
        </form>
      ) : (
        mostrarTitulo && (
          <div className="perfil-album__pie">
            <p className={`perfil-album__titulo${titulo ? '' : ' perfil-album__titulo--vacio'}`}>{nombre}</p>
            {propia && (
              <BotonCircular ref={lapiz} etiqueta={T.cambiarTitulo} icono="editar" tamanio="sm" className="ui-circular--plano" onClick={abrirEdicion} />
            )}
          </div>
        )
      )}
    </div>
  )
}

export default AlbumFototeca
