import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReordenable } from '../../hooks/useReordenable'
import { PerfilSeccionesService } from '../../services/perfilSeccionesService'
import { moverIndice } from '../../utils/reordenar'
import { CATALOGO, alternarVisible, porDefecto } from '../../utils/seccionesPerfil'
import { perfilSecciones, textoDeError } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import AsaArrastre from '../ui/AsaArrastre'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import Spinner from '../ui/Spinner'
import Switch from '../ui/Switch'
import '../../css/paginas/perfil.css'

const T = perfilSecciones.organizar

/**
 * Hoja "Organizar perfil": una fila por sección con "Mostrar" y un asa "⋮⋮" para reordenar arrastrando (o con el
 * teclado desde el asa: Espacio toma, flechas mueven, Espacio suelta, Escape cancela). Cada movimiento se anuncia en una
 * región `aria-live`. "Guardar" envía el orden; "Restablecer" vuelve al defecto
 * en la hoja (sin guardar). `onGuardado()` permite recargar el perfil; la hoja se cierra sola al guardar.
 */
function OrganizarPerfil({ onCerrar, onGuardado }) {
  const { avisar } = useToast()
  const [lista, setLista] = useState(null)
  const [errorCarga, setErrorCarga] = useState(null)
  const [errorGuardar, setErrorGuardar] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const reordenar = useReordenable({ cantidad: lista?.length ?? 0, alMover: (desde, hasta) => setLista((l) => moverIndice(l, desde, hasta)) })

  useEffect(() => {
    let vigente = true
    PerfilSeccionesService.configuracion()
      .then((datos) => vigente && setLista(datos?.secciones ?? porDefecto()))
      .catch((e) => vigente && setErrorCarga(e))
    return () => {
      vigente = false
    }
  }, [])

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
                  <li key={s.tipo} ref={reordenar.refFila(i)} className="perfil-organizar__fila" {...reordenar.estadoFila(i)}>
                    <span className="perfil-organizar__icono" aria-hidden="true">
                      <Icono nombre={icono} />
                    </span>
                    <h3>{titulo}</h3>
                    <Switch marcado={s.visible} etiqueta={`${T.mostrar} ${titulo}`} onCambio={() => setLista(alternarVisible(lista, s.tipo))} />
                    <AsaArrastre etiqueta={T.reordenar(titulo)} {...reordenar.propsAsa(i)} />
                  </li>
                )
              })}
            </ul>
            <p role="status" aria-live="polite" className="solo-lectores">
              {reordenar.anuncio}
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
