import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { chatService } from '../../services/chatService'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { chatGrupos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import CampoArchivo from '../ui/CampoArchivo'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import FilaUsuario from '../ui/FilaUsuario'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import Pasos from '../ui/Pasos'
import { useToast } from '../feedback/Toast'
import '../../css/paginas/chat.css'

const RETARDO_MS = 250
const TAMANIO_PAGINA = 30
/** Un grupo admite 32 personas: 31 elegidas más quien lo crea. */
export const MAXIMO_ELEGIDOS = 31
const MAXIMO_NOMBRE = 40

/**
 * Hoja "Nuevo grupo" en dos pasos. 1) Elegir amigos (casillas accesibles, búsqueda con 250 ms de retardo, chips
 * removibles y tope de 31). 2) Nombre y foto opcional. Al crear abre el hilo del grupo y avisa con un Toast; si el
 * servidor deja a alguien afuera lo cuenta sin decir por qué. Sin sesión de amigos muestra el estado vacío.
 */
function HojaNuevoGrupo({ onCerrar }) {
  const navegar = useNavigate()
  const { avisar } = useToast()
  const [paso, setPaso] = useState(0)
  const [consulta, setConsulta] = useState('')
  const [amigos, setAmigos] = useState({ lista: [], listo: false, error: null })
  const [elegidos, setElegidos] = useState(() => new Map())
  const [nombre, setNombre] = useState('')
  const [foto, setFoto] = useState(null)
  const [vistaFoto, setVistaFoto] = useState(null)
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState(null)
  const q = consulta.trim()

  useEffect(() => {
    const control = new AbortController()
    const temporizador = setTimeout(
      () => {
        chatService
          .candidatos(q, { signal: control.signal }, TAMANIO_PAGINA)
          .then((pagina) => !control.signal.aborted && setAmigos({ lista: pagina?.contenido ?? [], listo: true, error: null }))
          .catch((e) => !control.signal.aborted && setAmigos({ lista: [], listo: true, error: e }))
      },
      q ? RETARDO_MS : 0
    )
    return () => {
      clearTimeout(temporizador)
      control.abort()
    }
  }, [q])

  useEffect(() => {
    if (!foto) {
      setVistaFoto(null)
      return undefined
    }
    const url = URL.createObjectURL(foto)
    setVistaFoto(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

  const lista = useMemo(() => [...elegidos.values()], [elegidos])
  const completo = elegidos.size >= MAXIMO_ELEGIDOS

  const alternar = (persona) =>
    setElegidos((actual) => {
      const siguiente = new Map(actual)
      if (siguiente.has(persona.id)) siguiente.delete(persona.id)
      else if (siguiente.size < MAXIMO_ELEGIDOS) siguiente.set(persona.id, persona)
      return siguiente
    })

  const crear = async () => {
    setCreando(true)
    setError(null)
    try {
      const { conversacion, noAgregados = [] } = await chatService.crearGrupo({
        nombre: nombre.trim(),
        miembros: lista.map((p) => p.id),
      })
      let texto = chatGrupos.creado
      if (noAgregados.length > 0) texto = `${texto} ${chatGrupos.noAgregados(noAgregados.length)}`
      if (foto) {
        try {
          await chatService.subirFotoGrupo(conversacion.id, foto)
        } catch {
          texto = `${texto} ${chatGrupos.errorFoto}`
        }
      }
      avisar({ tipo: noAgregados.length > 0 ? 'aviso' : 'exito', texto })
      navegar(`/mensajes/${conversacion.id}`)
      onCerrar()
    } catch (e) {
      setError(textoDeError(e, chatGrupos.errorCrear))
      setCreando(false)
    }
  }

  const sinAmigos = amigos.listo && !amigos.error && amigos.lista.length === 0 && !q && elegidos.size === 0

  return (
    <HojaDialogo titulo={chatGrupos.nuevoGrupo} onCerrar={onCerrar}>
      <div className="chat-grupo-hoja">
        <Pasos pasos={chatGrupos.pasos} actual={paso} />

        {paso === 0 && (
          <>
            <Campo
              etiqueta={chatGrupos.buscarAmigos}
              type="search"
              icono="buscar"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value.slice(0, 50))}
              autoComplete="off"
            />
            {lista.length > 0 && (
              <div className="chat-grupo-hoja__elegidos">
                <p className="chat-grupo-hoja__contador" aria-live="polite">
                  {chatGrupos.elegidos(lista.length)}
                </p>
                <ul className="chat-grupo-hoja__chips">
                  {lista.map((p) => (
                    <li key={p.id}>
                      <button type="button" className="chat-grupo-chip" aria-label={chatGrupos.quitarElegido(p.nombre || p.username)} onClick={() => alternar(p)}>
                        <Avatar src={urlFotoUsuario(p)} nombre={nombreVisible(p)} tamanio="xs" />
                        <span>{p.nombre || p.username}</span>
                        <Icono nombre="cerrar" tamanio={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {completo && <p className="chat-grupo-hoja__aviso">{chatGrupos.topeElegidos}</p>}
            {!amigos.listo ? (
              <Esqueleto variante="fila" lineas={3} etiqueta="Cargando amigos…" />
            ) : amigos.error ? (
              <Alerta variante="error">{textoDeError(amigos.error, chatGrupos.errorCargar)}</Alerta>
            ) : sinAmigos ? (
              <EstadoVacio icono="amigos" texto={chatGrupos.sinAmigos} />
            ) : amigos.lista.length === 0 ? (
              <p className="chat-hilo__aviso">{chatGrupos.sinResultados}</p>
            ) : (
              <ul className="chat-grupo-hoja__lista">
                {amigos.lista.map((p) => {
                  const marcado = elegidos.has(p.id)
                  return (
                    <li key={p.id}>
                      <label className="chat-grupo-eleccion">
                        <input
                          type="checkbox"
                          className="chat-grupo-eleccion__casilla"
                          checked={marcado}
                          disabled={!marcado && completo}
                          onChange={() => alternar(p)}
                        />
                        <FilaUsuario nombre={nombreVisible(p)} username={p.username} foto={urlFotoUsuario(p)} verificado={p.verificado === true} />
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}
            <div className="chat-grupo-hoja__acciones">
              <Boton variante="primario" disabled={lista.length === 0} onClick={() => setPaso(1)}>
                {chatGrupos.siguiente}
              </Boton>
            </div>
          </>
        )}

        {paso === 1 && (
          <form
            className="chat-grupo-hoja__formulario"
            onSubmit={(e) => {
              e.preventDefault()
              if (nombre.trim() && !creando) crear()
            }}
          >
            <Campo
              etiqueta={chatGrupos.nombre}
              value={nombre}
              maxLength={MAXIMO_NOMBRE}
              onChange={(e) => setNombre(e.target.value)}
              autoComplete="off"
              autoFocus
            />
            <p className="chat-grupo-hoja__contador" aria-hidden="true">
              {nombre.length}/{MAXIMO_NOMBRE}
            </p>
            <CampoArchivo
              etiqueta={chatGrupos.foto}
              icono="camara"
              textoAccion={chatGrupos.agregarFoto}
              accept="image/jpeg,image/png,image/webp"
              vistaPrevia={vistaFoto}
              alt="Vista previa de la foto del grupo"
              nombreArchivo={foto?.name}
              onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
            />
            {error && <Alerta variante="error">{error}</Alerta>}
            <div className="chat-grupo-hoja__acciones">
              <Boton variante="fantasma" disabled={creando} onClick={() => setPaso(0)}>
                {chatGrupos.atras}
              </Boton>
              <Boton variante="primario" type="submit" disabled={!nombre.trim() || creando}>
                {creando ? chatGrupos.creando : chatGrupos.crear}
              </Boton>
            </div>
          </form>
        )}
      </div>
    </HojaDialogo>
  )
}

export default HojaNuevoGrupo
