import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useComentariosFoto } from '../../hooks/useComentariosFoto'
import { useEscritorio } from '../../hooks/useEscritorio'
import { tiempoRelativo } from '../../utils/tiempoRelativo'
import { fototecaInteraccionesTextos, textoDeError } from '../../utils/textos'
import { urlFotoUsuario } from '../../utils/usuarios'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import HojaDialogo from '../ui/HojaDialogo'
import NombreUsuario from '../ui/NombreUsuario'
import '../../css/paginas/perfil.css'
import '../../css/paginas/interaccionesFoto.css'

const T = fototecaInteraccionesTextos.hoja
const MAXIMO = T.maximo

/** Un comentario: avatar, nombre, tiempo y texto plano (los saltos de línea se respetan; nunca se interpreta HTML). */
function Comentario({ comentario, onEliminar }) {
  const { autor } = comentario
  const destino = comentario.propio || !autor.username ? '/perfil' : `/perfil/${autor.username}`
  return (
    <li className="perfil-comentario">
      <Link to={destino} className="perfil-comentario__avatar" aria-label={autor.nombre || autor.username}>
        <Avatar src={urlFotoUsuario(autor)} nombre={autor.nombre || autor.username} tamanio="xs" />
      </Link>
      <div className="perfil-comentario__cuerpo">
        <p className="perfil-comentario__cabecera">
          <Link to={destino} className="perfil-comentario__nombre">
            <NombreUsuario verificado={autor.verificado === true}>{autor.nombre || autor.username}</NombreUsuario>
          </Link>
          <span className="perfil-comentario__tiempo">{tiempoRelativo(comentario.creado)}</span>
        </p>
        <p className="perfil-comentario__texto">{comentario.texto}</p>
      </div>
      {comentario.puedeBorrar && (
        <button
          type="button"
          className="perfil-comentario__eliminar"
          aria-label={T.eliminarEtiqueta(autor.nombre || autor.username)}
          onClick={() => onEliminar(comentario)}
        >
          {T.eliminar}
        </button>
      )}
    </li>
  )
}

/**
 * Comentarios de la foto activa del visor. Hoja inferior en móvil y panel lateral desde 1024 px. Lista en orden de
 * lectura (más viejo arriba) con "Ver anteriores", compositor de 300 caracteres con un único botón primario
 * "Publicar" y el aviso de quién lo ve. Con los comentarios cerrados no hay compositor (`EstadoVacio` para un
 * tercero; la dueña sigue viendo los que ya había). Eliminar pide confirmación. Escape y el foco los resuelve la
 * hoja (`useDialogo`). `onNoDisponible` avisa si la foto dejó de ser visible (403/404).
 */
function HojaComentariosFoto({ duenioId, fotoId, esDuenio = false, enfocarCompositor = false, onCerrar, onNoDisponible, onCambio }) {
  const lateral = useEscritorio()
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const { items, hayAnteriores, cerrados, cargando, cargandoMas, error, noDisponible, verAnteriores, publicar, borrar, reintentar } =
    useComentariosFoto(duenioId, fotoId)
  const [texto, setTexto] = useState('')
  const [errorPublicar, setErrorPublicar] = useState('')
  const [publicando, setPublicando] = useState(false)
  const lista = useRef(null)
  const cuerpoRef = useRef(null)
  const alNoDisponible = useRef(onNoDisponible)
  alNoDisponible.current = onNoDisponible

  useEffect(() => {
    if (noDisponible) alNoDisponible.current?.()
  }, [noDisponible])

  // Al cargar y al publicar se baja al último; "Ver anteriores" antepone y no mueve el último.
  const ultimo = items.at(-1)?.id
  useEffect(() => {
    if (lista.current) lista.current.scrollTop = lista.current.scrollHeight
  }, [ultimo])

  const largo = [...texto].length
  const sobra = largo > MAXIMO
  const puedePublicar = texto.trim().length > 0 && !sobra && !publicando

  const enviar = async (evento) => {
    evento?.preventDefault()
    if (!puedePublicar) return
    setPublicando(true)
    setErrorPublicar('')
    try {
      await publicar(texto)
      onCambio?.(1)
      setTexto('')
    } catch (e) {
      setErrorPublicar(textoDeError(e, T.errorPublicar))
    } finally {
      setPublicando(false)
    }
  }

  const alTeclear = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) enviar(e)
  }

  const eliminar = async (comentario) => {
    const acepto = await confirmar({ titulo: T.confirmarTitulo, mensaje: T.confirmarMensaje, textoConfirmar: T.eliminar, destructivo: true })
    if (!acepto) return
    const ok = await borrar(comentario.id)
    if (ok) onCambio?.(-1)
    else avisar({ tipo: 'error', texto: T.errorEliminar })
  }

  let cuerpo
  if (cargando) {
    cuerpo = <Esqueleto variante="fila" lineas={3} etiqueta="Cargando comentarios…" />
  } else if (error) {
    cuerpo = (
      <Alerta variante="error" accion={{ texto: T.reintentar, onClick: reintentar }}>
        {textoDeError(error, T.errorCargar)}
      </Alerta>
    )
  } else if (cerrados && !esDuenio) {
    cuerpo = <EstadoVacio icono="candado" texto={T.cerrados} detalle={T.cerradosDetalle} />
  } else if (items.length === 0) {
    cuerpo = <EstadoVacio icono="chat" texto={T.vacio} />
  } else {
    cuerpo = (
      <>
        {hayAnteriores && (
          <Boton variante="secundario" className="perfil-comentarios__anteriores" onClick={verAnteriores} disabled={cargandoMas} aria-busy={cargandoMas}>
            {T.verAnteriores}
          </Boton>
        )}
        <ul className="perfil-comentarios__items">
          {items.map((c) => (
            <Comentario key={c.id} comentario={c} onEliminar={eliminar} />
          ))}
        </ul>
        {cerrados && esDuenio && <p className="perfil-comentarios__nota">{T.cerradosDueno}</p>}
      </>
    )
  }

  const compositor = !cerrados && !cargando && !error

  // Abierta desde "Escribí un comentario…": el cursor queda en el campo apenas aparece.
  useEffect(() => {
    if (enfocarCompositor && compositor) cuerpoRef.current?.querySelector('textarea')?.focus()
  }, [enfocarCompositor, compositor])

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar} lateral={lateral}>
      <div className="perfil-comentarios" ref={cuerpoRef}>
        <div className="perfil-comentarios__lista" ref={lista}>
          {cuerpo}
        </div>
        {compositor && (
          <form className="perfil-comentarios__compositor" onSubmit={enviar} onKeyDown={alTeclear}>
            <Campo
              as="textarea"
              etiqueta={T.campo}
              rows={2}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              error={sobra ? `Pasaste el máximo de ${MAXIMO} caracteres.` : undefined}
              disabled={publicando}
            />
            <div className="perfil-comentarios__pie">
              <span className="perfil-comentarios__aviso">{T.aviso}</span>
              <span className={`perfil-comentarios__contador${sobra ? ' perfil-comentarios__contador--sobra' : ''}`}>{T.contador(largo, MAXIMO)}</span>
            </div>
            {errorPublicar && <Alerta variante="error">{errorPublicar}</Alerta>}
            <Boton variante="primario" type="submit" disabled={!puedePublicar} aria-busy={publicando}>
              {publicando ? T.publicando : T.publicar}
            </Boton>
          </form>
        )}
      </div>
    </HojaDialogo>
  )
}

export default HojaComentariosFoto
