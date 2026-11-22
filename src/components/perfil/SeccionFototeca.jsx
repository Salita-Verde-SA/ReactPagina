import { useEffect, useRef, useState } from 'react'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import EstadoVacio from '../ui/EstadoVacio'
import SeccionCabecera from '../ui/SeccionCabecera'
import { TEXTOS, textoDeError } from '../../utils/textos'
import '../../css/paginas/perfil.css'

const MAXIMO = 30
const ID_TITULO = 'perfil-fototeca'

/**
 * Sección "Fototeca" del perfil propio. El título se renombra en el lugar (lápiz como el del @usuario):
 * Enter o ✓ guarda, Escape o ✕ cancela. `onGuardar(texto)` guarda en el servidor y devuelve el título efectivo
 * (texto vacío = vuelve a "Fototeca"); si lanza, se muestra el error y se sigue editando.
 * Todavía no hay subida de fotos: solo el estado vacío.
 */
function SeccionFototeca({ titulo, onGuardar }) {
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

  const abrir = () => {
    setValor(titulo)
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
    if (nuevo === titulo) {
      cerrar()
      return
    }
    setGuardando(true)
    try {
      await onGuardar(nuevo)
      setError('')
      cerrar()
    } catch (e) {
      setError(textoDeError(e, 'No pudimos guardar el nombre. Probá de nuevo.'))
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

  return (
    <section className="perfil-seccion perfil-fototeca" aria-labelledby={ID_TITULO}>
      {editando ? (
        <form className="perfil-fototeca__edicion" onSubmit={guardar} onKeyDown={alTeclear}>
          <Campo
            etiqueta="Nombre de la sección"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            maxLength={MAXIMO}
            error={error}
            disabled={guardando}
            autoFocus
          />
          <BotonCircular etiqueta="Guardar nombre" icono="check" tamanio="sm" type="submit" disabled={guardando} />
          <BotonCircular etiqueta="Cancelar" icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={cerrar} disabled={guardando} />
        </form>
      ) : (
        <SeccionCabecera
          id={ID_TITULO}
          titulo={titulo}
          acciones={
            <BotonCircular
              ref={lapiz}
              etiqueta="Cambiar el nombre de la sección"
              icono="editar"
              tamanio="sm"
              className="ui-circular--plano"
              onClick={abrir}
            />
          }
        />
      )}
      <EstadoVacio icono="imagen" texto={TEXTOS.fototecaVacia.texto} />
    </section>
  )
}

export default SeccionFototeca
