import { useEffect, useRef, useState } from 'react'
import { FototecaService } from '../../services/fototecaService'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.album
/** Tarjetas que se dibujan por pila: la portada y las que asoman detrás. */
const MAX_TARJETAS = 4

/**
 * Álbum de la Fototeca: una pila estática de tarjetas con la portada al frente y las demás asomando detrás. Un clic,
 * un toque o Enter llaman a `onAbrir(indice)` (el padre abre el visor coverflow con las fotos del álbum). El título
 * (opcional) va debajo; la dueña (`propia`) lo edita en el lugar con el lápiz (`onTitular(indice, texto)`, Enter
 * guarda, Escape cancela); sin título ve "Álbum n" atenuado y las demás personas no ven nada.
 */
function AlbumFototeca({ album, propia = false, onAbrir, onTitular }) {
  const { indice, titulo, fotos } = album
  const nombre = titulo || T.nombreSinTitulo(indice + 1)
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [volverFoco, setVolverFoco] = useState(false)
  const lapiz = useRef(null)

  useEffect(() => {
    if (!editando && volverFoco) {
      lapiz.current?.focus()
      setVolverFoco(false)
    }
  }, [editando, volverFoco])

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
    <div className="perfil-album">
      <button
        type="button"
        className="perfil-album__pila"
        aria-label={T.abrir(nombre, fotos.length)}
        onClick={() => onAbrir(indice)}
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
        <svg className="perfil-album__trazo" viewBox="0 0 132 132" aria-hidden="true" focusable="false">
          <path pathLength="1" d="M66 131 H9 A8 8 0 0 1 1 123 V9 A8 8 0 0 1 9 1 H66" />
          <path pathLength="1" d="M66 131 H123 A8 8 0 0 0 131 123 V9 A8 8 0 0 0 123 1 H66" />
        </svg>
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
