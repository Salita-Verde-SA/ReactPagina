import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { chatService } from '../../services/chatService'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { urlFotoGrupo } from '../../utils/grupos'
import { chatGrupos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import CampoArchivo from '../ui/CampoArchivo'
import Esqueleto from '../ui/Esqueleto'
import FilaUsuario from '../ui/FilaUsuario'
import HojaDialogo from '../ui/HojaDialogo'
import Insignia from '../ui/Insignia'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import '../../css/paginas/chat.css'

/** Una fila de integrante: identidad, insignia "Admin"/"Vos" y, para administradores, sus acciones (no sobre sí mismos). */
function FilaMiembro({ miembro, soyAdmin, ocupado, onAdmin, onQuitar }) {
  const { usuario, admin, soyYo } = miembro
  const nombre = nombreVisible(usuario)
  const corto = usuario.nombre || usuario.username
  return (
    <li className="chat-miembro">
      <FilaUsuario
        nombre={soyYo ? chatGrupos.vos : nombre}
        username={soyYo ? undefined : usuario.username}
        foto={urlFotoUsuario(usuario)}
        verificado={usuario.verificado === true}
        estado={usuario.estadoActividad}
        accion={admin ? <Insignia>{chatGrupos.admin}</Insignia> : null}
      />
      {soyAdmin && !soyYo && (
        <div className="chat-miembro__acciones">
          <Boton variante="fantasma" disabled={ocupado} aria-label={`${admin ? chatGrupos.quitarAdmin : chatGrupos.hacerAdmin}: ${corto}`} onClick={() => onAdmin(miembro, !admin)}>
            {admin ? chatGrupos.quitarAdmin : chatGrupos.hacerAdmin}
          </Boton>
          <Boton variante="peligro" disabled={ocupado} aria-label={`${chatGrupos.quitarDelGrupo}: ${corto}`} onClick={() => onQuitar(miembro)}>
            {chatGrupos.quitarDelGrupo}
          </Boton>
        </div>
      )}
    </li>
  )
}

/** Sub-vista de administradores: elegir amigos aptos que aún no están y agregarlos. */
function VistaAgregar({ grupoId, onVolver, onListo }) {
  const { avisar } = useToast()
  const [estado, setEstado] = useState({ lista: [], listo: false, error: null })
  const [elegidos, setElegidos] = useState(() => new Set())
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const control = new AbortController()
    chatService
      .candidatosDeGrupo(grupoId, '', { signal: control.signal })
      .then((pagina) => !control.signal.aborted && setEstado({ lista: pagina?.contenido ?? [], listo: true, error: null }))
      .catch((error) => !control.signal.aborted && setEstado({ lista: [], listo: true, error }))
    return () => control.abort()
  }, [grupoId])

  const alternar = (id) =>
    setElegidos((actual) => {
      const siguiente = new Set(actual)
      if (!siguiente.delete(id)) siguiente.add(id)
      return siguiente
    })

  const agregar = async () => {
    setEnviando(true)
    try {
      const { noAgregados = [] } = (await chatService.agregarMiembros(grupoId, [...elegidos])) ?? {}
      avisar(
        noAgregados.length > 0
          ? { tipo: 'aviso', texto: `${chatGrupos.agregados} ${chatGrupos.noAgregados(noAgregados.length)}` }
          : { tipo: 'exito', texto: chatGrupos.agregados }
      )
      onListo()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, chatGrupos.errorAccion) })
      setEnviando(false)
    }
  }

  return (
    <div className="chat-grupo-hoja">
      {!estado.listo ? (
        <Esqueleto variante="fila" lineas={3} etiqueta="Cargando amigos…" />
      ) : estado.error ? (
        <Alerta variante="error">{textoDeError(estado.error, chatGrupos.errorCargar)}</Alerta>
      ) : estado.lista.length === 0 ? (
        <p className="chat-hilo__aviso">{chatGrupos.sinCandidatos}</p>
      ) : (
        <ul className="chat-grupo-hoja__lista">
          {estado.lista.map((p) => (
            <li key={p.id}>
              <label className="chat-grupo-eleccion">
                <input type="checkbox" className="chat-grupo-eleccion__casilla" checked={elegidos.has(p.id)} onChange={() => alternar(p.id)} />
                <FilaUsuario nombre={nombreVisible(p)} username={p.username} foto={urlFotoUsuario(p)} verificado={p.verificado === true} />
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="chat-grupo-hoja__acciones">
        <Boton variante="fantasma" onClick={onVolver} disabled={enviando}>
          {chatGrupos.atras}
        </Boton>
        <Boton variante="primario" disabled={elegidos.size === 0 || enviando} onClick={agregar}>
          {chatGrupos.agregar}
        </Boton>
      </div>
    </div>
  )
}

/** Sub-vista de administradores: cambiar el nombre y la foto del grupo. */
function VistaEditar({ conversacion, onVolver, onListo }) {
  const { avisar } = useToast()
  const { grupo } = conversacion
  const [nombre, setNombre] = useState(grupo.nombre)
  const [guardando, setGuardando] = useState(false)
  const foto = urlFotoGrupo(conversacion.id, grupo)

  const ejecutar = async (accion, texto) => {
    setGuardando(true)
    try {
      await accion()
      avisar({ tipo: 'exito', texto })
      onListo()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, chatGrupos.errorAccion) })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="chat-grupo-hoja">
      <Campo etiqueta={chatGrupos.nombre} value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} autoComplete="off" />
      <CampoArchivo
        etiqueta={chatGrupos.fotoDelGrupo}
        icono="camara"
        textoAccion={chatGrupos.agregarFoto}
        accept="image/jpeg,image/png,image/webp"
        vistaPrevia={foto}
        alt={grupo.nombre}
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          if (archivo) ejecutar(() => chatService.subirFotoGrupo(conversacion.id, archivo), chatGrupos.guardado)
        }}
      />
      {grupo.tieneFoto && (
        <Boton variante="fantasma" disabled={guardando} onClick={() => ejecutar(() => chatService.quitarFotoGrupo(conversacion.id), chatGrupos.guardado)}>
          {chatGrupos.quitarFoto}
        </Boton>
      )}
      <div className="chat-grupo-hoja__acciones">
        <Boton variante="fantasma" onClick={onVolver} disabled={guardando}>
          {chatGrupos.atras}
        </Boton>
        <Boton
          variante="primario"
          disabled={guardando || !nombre.trim() || nombre.trim() === grupo.nombre}
          onClick={() => ejecutar(() => chatService.editarGrupo(conversacion.id, nombre.trim()), chatGrupos.guardado)}
        >
          {chatGrupos.guardar}
        </Boton>
      </div>
    </div>
  )
}

/**
 * Hoja de integrantes de un grupo. Todos ven a los miembros que pueden ver (el servidor omite a quienes no) y pueden
 * salir; los administradores además agregan personas, editan el grupo, nombran o quitan administradores y quitan
 * miembros. Quitar y salir se confirman. Salir vuelve a `/mensajes` y quita el grupo de la lista.
 */
function HojaMiembros({ conversacion, onCerrar }) {
  const navegar = useNavigate()
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const { id, grupo } = conversacion
  const soyAdmin = grupo.soyAdmin === true
  const [vista, setVista] = useState('miembros')
  const [estado, setEstado] = useState({ lista: [], listo: false, error: null })
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(
    (senal) =>
      chatService
        .miembros(id, senal ? { signal: senal } : undefined)
        .then((lista) => !senal?.aborted && setEstado({ lista: lista ?? [], listo: true, error: null }))
        .catch((error) => !senal?.aborted && setEstado({ lista: [], listo: true, error })),
    [id]
  )

  useEffect(() => {
    const control = new AbortController()
    cargar(control.signal)
    return () => control.abort()
  }, [cargar])

  const accion = async (hacer) => {
    setOcupado(true)
    try {
      await hacer()
      await cargar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, chatGrupos.errorAccion) })
    } finally {
      setOcupado(false)
    }
  }

  const quitar = async (miembro) => {
    const nombre = miembro.usuario.nombre || miembro.usuario.username
    const ok = await confirmar({
      titulo: chatGrupos.confirmarQuitarTitulo,
      mensaje: chatGrupos.confirmarQuitarMensaje.replace('{nombre}', nombre),
      textoConfirmar: 'Quitar',
      destructivo: true,
    })
    if (ok) await accion(() => chatService.quitarMiembro(id, miembro.usuario.id))
  }

  const salir = async () => {
    const ok = await confirmar({
      titulo: chatGrupos.confirmarSalirTitulo,
      mensaje: chatGrupos.confirmarSalirMensaje,
      textoConfirmar: 'Salir',
      destructivo: true,
    })
    if (!ok) return
    setOcupado(true)
    try {
      await chatService.salir(id)
      navegar('/mensajes')
      onCerrar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, chatGrupos.errorAccion) })
      setOcupado(false)
    }
  }

  const titulo = vista === 'agregar' ? chatGrupos.agregarPersonas : vista === 'editar' ? chatGrupos.editarGrupo : chatGrupos.integrantes

  return (
    <HojaDialogo titulo={titulo} onCerrar={onCerrar}>
      {vista === 'agregar' ? (
        <VistaAgregar
          grupoId={id}
          onVolver={() => setVista('miembros')}
          onListo={() => {
            setVista('miembros')
            cargar()
          }}
        />
      ) : vista === 'editar' ? (
        <VistaEditar conversacion={conversacion} onVolver={() => setVista('miembros')} onListo={() => setVista('miembros')} />
      ) : (
        <div className="chat-grupo-hoja">
          {soyAdmin && (
            <div className="chat-grupo-hoja__acciones chat-grupo-hoja__acciones--inicio">
              <Boton variante="secundario" onClick={() => setVista('agregar')}>
                {chatGrupos.agregarPersonas}
              </Boton>
              <Boton variante="secundario" onClick={() => setVista('editar')}>
                {chatGrupos.editarGrupo}
              </Boton>
            </div>
          )}
          {!estado.listo ? (
            <Esqueleto variante="fila" lineas={3} etiqueta="Cargando integrantes…" />
          ) : estado.error ? (
            <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: () => cargar() }}>
              {textoDeError(estado.error, chatGrupos.errorCargar)}
            </Alerta>
          ) : (
            <ul className="chat-grupo-hoja__lista" aria-label={chatGrupos.integrantes}>
              {estado.lista.map((m) => (
                <FilaMiembro
                  key={m.usuario.id}
                  miembro={m}
                  soyAdmin={soyAdmin}
                  ocupado={ocupado}
                  onAdmin={(miembro, hacer) => accion(() => chatService.cambiarAdmin(id, miembro.usuario.id, hacer))}
                  onQuitar={quitar}
                />
              ))}
            </ul>
          )}
          <div className="chat-grupo-hoja__acciones">
            <Boton variante="peligro" disabled={ocupado} onClick={salir}>
              {chatGrupos.salir}
            </Boton>
          </div>
        </div>
      )}
    </HojaDialogo>
  )
}

export default HojaMiembros
