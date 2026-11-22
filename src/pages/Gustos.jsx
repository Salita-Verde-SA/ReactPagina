import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LOCALIDADES } from '../context/LocalidadContext'
import { GustosService } from '../services/gustosService'
import { textoDeError } from '../utils/textos'
import { OPCIONES_DIA, OPCIONES_GENERO, OPCIONES_TIPO, alternar, seleccionDesde } from '../utils/gustos'
import EstadoConsulta from '../components/EstadoConsulta'
import { useToast } from '../components/feedback/Toast'
import Boton from '../components/ui/Boton'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Chip from '../components/ui/Chip'
import DeslizadorPrecio from '../components/ui/DeslizadorPrecio'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import '../css/paginas/gustos.css'

const OPCIONES_LOCALIDAD = LOCALIDADES.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre }))

function Grupo({ titulo, subtitulo, opciones, elegidos, onAlternar }) {
  return (
    <section className="gustos-grupo" aria-label={titulo}>
      <SeccionCabecera titulo={titulo} subtitulo={subtitulo} />
      <div className="gustos-chips">
        {opciones.map(({ valor, etiqueta }) => (
          <Chip key={valor} etiqueta={etiqueta} activo={elegidos.includes(valor)} onClick={() => onAlternar(valor)} />
        ))}
      </div>
    </section>
  )
}

/**
 * Gustos del usuario (para recomendar mejor). `onboarding`: pantalla de bienvenida tras el registro, con
 * "Ahora no" (guarda vacío) y sin "Volver"; si no, es la edición desde Configuración > "Tus gustos".
 */
function Gustos({ onboarding = false }) {
  const navigate = useNavigate()
  const { avisar } = useToast()
  const [seleccion, setSeleccion] = useState(null)
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    setError(null)
    GustosService.obtener()
      .then((datos) => vigente && setSeleccion(seleccionDesde(datos)))
      .catch((e) => vigente && setError(textoDeError(e, 'No pudimos cargar tus gustos')))
    return () => {
      vigente = false
    }
  }, [intento])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])
  const cambiar = (campo, valor) => setSeleccion((s) => ({ ...s, [campo]: alternar(s[campo], valor) }))

  const guardar = async (datos, alTerminar) => {
    setGuardando(true)
    try {
      await GustosService.guardar(datos)
      if (!onboarding) avisar({ texto: 'Guardamos tus gustos', tipo: 'exito' })
      alTerminar?.()
    } catch {
      avisar({ texto: 'No pudimos guardar tus gustos. Probá de nuevo.', tipo: 'error' })
    } finally {
      setGuardando(false)
    }
  }

  const alInicio = () => navigate('/')
  const omitir = () => guardar(seleccionDesde(null), alInicio)

  return (
    <div className="ui-pagina ui-pagina--estrecha gustos">
      <CabeceraPagina
        titulo={onboarding ? 'Contanos qué te gusta' : 'Tus gustos'}
        subtitulo={
          onboarding
            ? 'Así te recomendamos mejores salidas. Lo podés cambiar cuando quieras en Configuración.'
            : 'Los usamos para recomendarte eventos. Solo vos los ves.'
        }
        volverA={onboarding ? undefined : '/configuracion'}
        volverTexto="Volver"
      />

      <EstadoConsulta
        cargando={!seleccion && !error}
        error={error}
        onReintentar={reintentar}
        textoCarga="Cargando tus gustos…"
      />

      {seleccion && (
        <>
          <Grupo titulo="Géneros" subtitulo="Qué música te gusta." opciones={OPCIONES_GENERO}
            elegidos={seleccion.generos} onAlternar={(v) => cambiar('generos', v)} />
          <Grupo titulo="Tipos de lugar" subtitulo="A dónde te gusta salir." opciones={OPCIONES_TIPO}
            elegidos={seleccion.tiposLugar} onAlternar={(v) => cambiar('tiposLugar', v)} />
          <Grupo titulo="Localidades" subtitulo="Dónde te queda cómodo." opciones={OPCIONES_LOCALIDAD}
            elegidos={seleccion.localidades} onAlternar={(v) => cambiar('localidades', v)} />
          <Grupo titulo="Días" subtitulo="Cuándo salís más." opciones={OPCIONES_DIA}
            elegidos={seleccion.dias} onAlternar={(v) => cambiar('dias', v)} />
          <section className="gustos-grupo" aria-label="Precio">
            <SeccionCabecera titulo="Precio" subtitulo="Hasta cuánto querés pagar la entrada." />
            <DeslizadorPrecio
              valor={seleccion.precioMax === null ? undefined : String(seleccion.precioMax)}
              onCambio={(v) => setSeleccion((s) => ({ ...s, precioMax: v === undefined ? null : Number(v) }))}
            />
          </section>

          <div className="gustos-acciones">
            <Boton variante="primario" disabled={guardando} onClick={() => guardar(seleccion, onboarding ? alInicio : undefined)}>
              {onboarding ? 'Guardar y seguir' : 'Guardar'}
            </Boton>
            {onboarding && (
              <Boton variante="secundario" disabled={guardando} onClick={omitir}>
                Ahora no
              </Boton>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default Gustos
