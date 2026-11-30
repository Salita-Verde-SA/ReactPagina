import { useCallback, useEffect, useRef, useState } from 'react'
import { PersonalizacionService } from '../services/personalizacionService'
import { senalesService } from '../services/senalesService'
import { personalizacionTextos, textoDeError } from '../utils/textos'
import { etiquetaGenero, lugaresData } from '../utils/catalogos'
import { LOCALIDADES } from '../utils/localidades'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import Switch from '../components/ui/Switch'
import Boton from '../components/ui/Boton'
import Alerta from '../components/ui/Alerta'
import Esqueleto from '../components/ui/Esqueleto'
import { useConfirmar } from '../components/feedback/Confirmar'
import { useToast } from '../components/feedback/Toast'
import '../css/paginas/configuracion.css'
import '../css/ui/personalizacion.css'

function ListaChips({ titulo, items }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3>{titulo}</h3>
      <ul className="personalizacion-chips">
        {items.map((texto) => (
          <li key={texto}>{texto}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Personalización: pausar o reanudar el aprendizaje, ver lo que se aprendió (solo lo positivo y sin números),
 * borrar el historial y restablecer "No me interesa". Todo es de la persona autenticada.
 */
function Personalizacion() {
  const textos = personalizacionTextos.pagina
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [intento, setIntento] = useState(0)
  const enVuelo = useRef(false)

  useEffect(() => {
    const controlador = new AbortController()
    setError(null)
    PersonalizacionService.obtener({ signal: controlador.signal })
      .then((d) => {
        if (controlador.signal.aborted) return
        setDatos(d)
        senalesService.configurar({ pausada: Boolean(d?.pausada) })
      })
      .catch((e) => !controlador.signal.aborted && e?.name !== 'AbortError' && setError(e))
    return () => controlador.abort()
  }, [intento])

  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  const cambiarAprendizaje = async (aprender) => {
    if (enVuelo.current || !datos) return
    enVuelo.current = true
    const anterior = datos
    setDatos({ ...datos, pausada: !aprender })
    try {
      const respuesta = await PersonalizacionService.pausar(!aprender)
      setDatos(respuesta)
      senalesService.configurar({ pausada: !aprender })
    } catch (e) {
      setDatos(anterior)
      avisar({ tipo: 'error', texto: textos.errorGuardar })
      void e
    } finally {
      enVuelo.current = false
    }
  }

  const borrar = async (pedido, { titulo, mensaje, textoConfirmar, hecho }) => {
    if (enVuelo.current) return
    if (!(await confirmar({ titulo, mensaje, textoConfirmar, destructivo: true }))) return
    enVuelo.current = true
    try {
      await pedido()
      avisar({ tipo: 'exito', texto: hecho })
      recargar()
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, textos.errorGuardar) })
    } finally {
      enVuelo.current = false
    }
  }

  const cabecera = (
    <CabeceraPagina
      titulo={textos.titulo}
      subtitulo={textos.subtitulo}
      volverA="/configuracion"
      volverTexto="Volver a configuración"
    />
  )

  if (error) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        {cabecera}
        <Alerta variante="error" accion={{ texto: textos.reintentar, onClick: recargar }}>
          {textoDeError(error, textos.errorCargar)}
        </Alerta>
      </div>
    )
  }
  if (!datos) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        {cabecera}
        <Esqueleto variante="fila" lineas={3} etiqueta="Cargando personalización…" />
      </div>
    )
  }

  const aprendido = datos.aprendido ?? {}
  const nombreLocalidad = (id) => LOCALIDADES.find((l) => l.id === id)?.nombre ?? id
  const nombreTipo = (tipo) => lugaresData.find((l) => l.tipoLugar === tipo)?.label ?? tipo
  const grupos = [
    { titulo: textos.generos, items: (aprendido.generos ?? []).map(etiquetaGenero) },
    { titulo: textos.tipos, items: (aprendido.tiposLugar ?? []).map(nombreTipo) },
    { titulo: textos.localidades, items: (aprendido.localidades ?? []).map(nombreLocalidad) },
    { titulo: textos.lugares, items: (aprendido.lugares ?? []).map((l) => l.nombre) },
  ]
  const hayAprendido = grupos.some((g) => g.items.length > 0)

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      {cabecera}

      <section className="ajustes-grupo" aria-labelledby="pers-aprender">
        <SeccionCabecera id="pers-aprender" titulo="Aprendizaje" />
        <div className="personalizacion-fila">
          <div className="personalizacion-fila__texto">
            <strong>{textos.interruptor}</strong>
            <span>{datos.pausada ? textos.pausada : textos.interruptorTexto}</span>
          </div>
          <Switch marcado={!datos.pausada} etiqueta={textos.interruptor} onCambio={cambiarAprendizaje} />
        </div>
        {senalesService.rastreoBloqueado() && <Alerta variante="info">{textos.rastreoBloqueado}</Alerta>}
        <p className="personalizacion-nota">{textos.retencion(datos.retencionDias)}</p>
      </section>

      <section className="ajustes-grupo" aria-labelledby="pers-resumen">
        <SeccionCabecera id="pers-resumen" titulo={textos.resumenTitulo} />
        {hayAprendido ? (
          <div className="personalizacion-aprendido">
            {grupos.map((g) => (
              <ListaChips key={g.titulo} titulo={g.titulo} items={g.items} />
            ))}
          </div>
        ) : (
          <p className="personalizacion-nota">{textos.resumenVacio}</p>
        )}
        <p className="personalizacion-nota">{textos.conteo(datos.senales ?? 0, datos.descartes ?? 0)}</p>
      </section>

      <section className="ajustes-grupo" aria-labelledby="pers-control">
        <SeccionCabecera id="pers-control" titulo={textos.control} />
        <div className="personalizacion-controles">
          <Boton
            variante="secundario"
            onClick={() =>
              borrar(PersonalizacionService.borrarSenales, {
                titulo: textos.borrarTitulo,
                mensaje: textos.borrarMensaje,
                textoConfirmar: textos.borrarConfirmar,
                hecho: textos.borrado,
              })
            }
          >
            {textos.borrar}
          </Boton>
          <Boton
            variante="secundario"
            onClick={() =>
              borrar(PersonalizacionService.borrarDescartes, {
                titulo: textos.restablecerTitulo,
                mensaje: textos.restablecerMensaje,
                textoConfirmar: textos.restablecerConfirmar,
                hecho: textos.restablecido,
              })
            }
          >
            {textos.restablecer}
          </Boton>
        </div>
      </section>
    </div>
  )
}

export default Personalizacion
