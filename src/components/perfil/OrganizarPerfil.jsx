import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PerfilSeccionesService } from '../../services/perfilSeccionesService'
import { CATALOGO, alternarVisible, moverSeccion, porDefecto, posicionDe } from '../../utils/seccionesPerfil'
import { perfilSecciones, textoDeError } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import Spinner from '../ui/Spinner'
import Switch from '../ui/Switch'
import '../../css/paginas/perfil.css'

const T = perfilSecciones.organizar

/**
 * Hoja "Organizar perfil": una fila por sección con "Mostrar" y botones subir/bajar (sin arrastrar: funciona con
 * teclado, táctil y lector de pantalla). El foco se conserva en el botón usado (si llega al borde pasa al opuesto)
 * y cada movimiento se anuncia en una región `aria-live`. "Guardar" envía el orden; "Restablecer" vuelve al defecto
 * en la hoja (sin guardar). `onGuardado()` permite recargar el perfil; la hoja se cierra sola al guardar.
 */
function OrganizarPerfil({ onCerrar, onGuardado }) {
  const { avisar } = useToast()
  const [lista, setLista] = useState(null)
  const [errorCarga, setErrorCarga] = useState(null)
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [anuncio, setAnuncio] = useState('')
  const [foco, setFoco] = useState(null)
  const botones = useRef({})

  useEffect(() => {
    let vigente = true
    PerfilSeccionesService.configuracion()
      .then((datos) => vigente && setLista(datos?.secciones ?? porDefecto()))
      .catch((e) => vigente && setErrorCarga(e))
    return () => {
      vigente = false
    }
  }, [])

  // Tras mover, devuelve el foco al mismo botón; si quedó deshabilitado (borde), al opuesto de la misma fila.
  useEffect(() => {
    if (!foco) return
    const mismo = botones.current[`${foco.tipo}:${foco.sentido}`]
    const opuesto = botones.current[`${foco.tipo}:${foco.sentido === 'subir' ? 'bajar' : 'subir'}`]
    ;(mismo && !mismo.disabled ? mismo : opuesto)?.focus()
    setFoco(null)
  }, [foco, lista])

  const mover = (indice, delta, sentido) => {
    const tipo = lista[indice].tipo
    const nueva = moverSeccion(lista, indice, delta)
    setLista(nueva)
    setAnuncio(T.posicion(CATALOGO[tipo].titulo, posicionDe(nueva, tipo), nueva.length))
    setFoco({ tipo, sentido })
  }

  const guardar = async () => {
    setGuardando(true)
    setErrorGuardar(null)
    try {
      await PerfilSeccionesService.guardar(lista)
      avisar({ tipo: 'exito', texto: T.guardado })
      await onGuardado?.()
      onCerrar()
    } catch (e) {
      setErrorGuardar(e)
      setGuardando(false)
    }
  }

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={onCerrar}>
      <div className="perfil-organizar">
        <p className="perfil-organizar__ayuda">{T.ayuda}</p>
        {errorCarga && <Alerta variante="error">{textoDeError(errorCarga, T.errorCargar)}</Alerta>}
        {!lista && !errorCarga && <Spinner etiqueta="Cargando…" />}
        {lista && (
          <>
            <ul className="perfil-organizar__lista">
              {lista.map((s, i) => {
                const { titulo, icono } = CATALOGO[s.tipo]
                return (
                  <li key={s.tipo} className="perfil-organizar__fila">
                    <span className="perfil-organizar__icono" aria-hidden="true">
                      <Icono nombre={icono} />
                    </span>
                    <h3>{titulo}</h3>
                    <Switch marcado={s.visible} etiqueta={`${T.mostrar} ${titulo}`} onCambio={() => setLista(alternarVisible(lista, s.tipo))} />
                    <BotonCircular
                      ref={(el) => {
                        botones.current[`${s.tipo}:subir`] = el
                      }}
                      etiqueta={T.subir(titulo)}
                      icono="chevron"
                      tamanio="sm"
                      className="perfil-organizar__subir"
                      disabled={i === 0}
                      onClick={() => mover(i, -1, 'subir')}
                    />
                    <BotonCircular
                      ref={(el) => {
                        botones.current[`${s.tipo}:bajar`] = el
                      }}
                      etiqueta={T.bajar(titulo)}
                      icono="chevron"
                      tamanio="sm"
                      className="perfil-organizar__bajar"
                      disabled={i === lista.length - 1}
                      onClick={() => mover(i, 1, 'bajar')}
                    />
                  </li>
                )
              })}
            </ul>
            <p role="status" aria-live="polite" className="solo-lectores">
              {anuncio}
            </p>
            <p className="perfil-organizar__nota">
              {T.notaAudiencia} <Link to="/configuracion/privacidad">{T.enlaceAudiencia}</Link>
            </p>
            {errorGuardar && <Alerta variante="error">{textoDeError(errorGuardar, T.errorGuardar)}</Alerta>}
            <div className="perfil-organizar__acciones">
              <Boton variante="fantasma" onClick={() => setLista(porDefecto())} disabled={guardando}>
                {T.restablecer}
              </Boton>
              <Boton variante="primario" onClick={guardar} disabled={guardando}>
                {guardando ? T.guardando : T.guardar}
              </Boton>
            </div>
          </>
        )}
      </div>
    </HojaDialogo>
  )
}

export default OrganizarPerfil
