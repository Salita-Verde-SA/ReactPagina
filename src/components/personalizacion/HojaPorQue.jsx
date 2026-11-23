import { useCallback, useEffect, useState } from 'react'
import { PersonalizacionService } from '../../services/personalizacionService'
import { personalizacionTextos } from '../../utils/textos'
import HojaDialogo from '../ui/HojaDialogo'
import Boton from '../ui/Boton'
import Spinner from '../ui/Spinner'
import Alerta from '../ui/Alerta'
import '../../css/ui/personalizacion.css'

/**
 * "¿Por qué veo esto?": los motivos (hasta 4) por los que se recomienda un evento a quien lo pregunta, con el mismo
 * texto de la lista. Cada motivo cita solo algo que esa persona hizo; no hay datos de otras personas.
 */
function HojaPorQue({ eventoId, onCerrar }) {
  const textos = personalizacionTextos.porQue
  const [estado, setEstado] = useState({ cargando: true, error: false, motivos: [] })
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setEstado({ cargando: true, error: false, motivos: [] })
    PersonalizacionService.motivos(eventoId, { signal: controlador.signal })
      .then((datos) => {
        if (!controlador.signal.aborted) setEstado({ cargando: false, error: false, motivos: datos?.motivos ?? [] })
      })
      .catch((error) => {
        if (controlador.signal.aborted || error?.name === 'AbortError') return
        setEstado({ cargando: false, error: true, motivos: [] })
      })
    return () => controlador.abort()
  }, [eventoId, intento])

  const reintentar = useCallback(() => setIntento((n) => n + 1), [])

  return (
    <HojaDialogo titulo={textos.titulo} onCerrar={onCerrar}>
      <div className="ui-por-que">
        {estado.cargando && <Spinner etiqueta="Cargando motivos…" />}
        {estado.error && (
          <Alerta variante="error" accion={{ texto: personalizacionTextos.pagina.reintentar, onClick: reintentar }}>
            {textos.error}
          </Alerta>
        )}
        {!estado.cargando && !estado.error && (
          <>
            {estado.motivos.length > 0 ? (
              <>
                <p>{textos.intro}</p>
                <ul className="ui-por-que__lista">
                  {estado.motivos.map((m) => (
                    <li key={m.codigo ?? m.texto}>{m.texto}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p>{textos.vacio}</p>
            )}
            <Boton variante="secundario" to="/configuracion/personalizacion" onClick={onCerrar}>
              {textos.ajustar}
            </Boton>
          </>
        )}
      </div>
    </HojaDialogo>
  )
}

export default HojaPorQue
