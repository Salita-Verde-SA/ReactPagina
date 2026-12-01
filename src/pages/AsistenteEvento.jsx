import { useEffect, useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import PasoDatos from '../components/asistente/PasoDatos'
import PasoEntradas from '../components/asistente/PasoEntradas'
import PasoFotos from '../components/asistente/PasoFotos'
import PasoRevision from '../components/asistente/PasoRevision'
import { useToast } from '../components/feedback/Toast'
import Boton from '../components/ui/Boton'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import EstadoVacio from '../components/ui/EstadoVacio'
import Icono from '../components/ui/Icono'
import Pasos from '../components/ui/Pasos'
import Spinner from '../components/ui/Spinner'
import Alerta from '../components/ui/Alerta'
import { useAsistenteEvento } from '../hooks/useAsistenteEvento'
import { PASOS, PASO_DATOS, PASO_ENTRADAS, PASO_FOTOS, PASO_REVISION, eventoParaVistaPrevia } from '../utils/asistenteEvento'
import { asistenteEvento as T } from '../utils/textos'
import EventoCard from '../components/EventoCard'
import '../css/paginas/asistenteEvento.css'

const PANEL = '/vista-admin-boliche'

/**
 * Asistente de evento en cuatro pasos (Fotos, Datos, Entradas y precios, Revisión). Crear: lineal, valida el paso al
 * avanzar y guarda el borrador solo. Editar un evento publicado: pasos en cualquier orden y "Guardar cambios" siempre a
 * mano. Menos de 1024 px la navegación va en una barra fija de vidrio; desde 1024 px una columna con la vista previa en
 * vivo acompaña los pasos 2 y 3.
 */
function AsistenteEvento() {
  const { eventoId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { avisar } = useToast()
  const ahora = useMemo(() => () => new Date(), [])
  const asistente = useAsistenteEvento({
    eventoId,
    lugarInicialId: params.get('lugar') ?? undefined,
    ahora,
    alPublicar: (id) => {
      avisar({ texto: eventoId && !asistente.esBorrador ? T.cambiosGuardados : T.eventoPublicado, tipo: 'exito' })
      navigate(`/evento/${encodeURIComponent(id)}`)
    },
  })
  const { estado, paso, errores, cambiar, lugar, lugaresVerificados, intentoFoco } = asistente

  // Al fallar la validación, el foco va al primer campo con error
  useEffect(() => {
    if (intentoFoco === 0) return
    const primero = Object.keys(errores)[0]
    if (!primero) return
    const campo = document.getElementById(`campo-${primero}`)
    campo?.focus?.()
    campo?.scrollIntoView?.({ block: 'center' })
  }, [intentoFoco, errores])

  const alElegirLugar = (lugarId) => {
    const nuevo = lugaresVerificados.find((l) => String(l.id) === String(lugarId))
    const eranLosDelLugar = JSON.stringify(estado.generos) === JSON.stringify(lugar?.generos ?? [])
    cambiar({ lugarId, ...(eranLosDelLugar ? { generos: nuevo?.generos ?? [] } : {}) })
  }

  if (asistente.cargando) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <Spinner etiqueta={T.cargando} mostrarEtiqueta />
      </div>
    )
  }
  if (asistente.errorCarga) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <CabeceraPagina titulo={T.editar} />
        <div role="alert">
          <EstadoVacio icono="alerta" texto={asistente.errorCarga.noEncontrado ? T.noExiste : T.errorCarga} accion={{ texto: T.volver, to: PANEL, variante: 'secundario' }} />
        </div>
      </div>
    )
  }
  if (!eventoId && lugaresVerificados.length === 0) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <CabeceraPagina titulo={T.crear} volverA={PANEL} volverTexto={T.volver} />
        <EstadoVacio icono="pin" texto={T.sinLugarTitulo} detalle={T.sinLugarTexto} accion={{ texto: T.irAlPanel, to: PANEL, variante: 'primario' }} />
      </div>
    )
  }

  const edicion = Boolean(eventoId) && !asistente.esBorrador
  const ultimo = paso === PASO_REVISION
  const guardado = asistente.guardado
  const vistaPrevia = eventoParaVistaPrevia(estado, { id: asistente.borradorId ?? 'vista-previa', lugar, ahora: new Date() })
  const conLateral = paso === PASO_DATOS || paso === PASO_ENTRADAS

  const accionFinal = edicion ? asistente.guardarCambios : asistente.publicar
  const textoFinal = edicion ? (asistente.ocupado ? T.guardandoCambios : T.guardarCambios) : asistente.ocupado ? T.publicando : T.publicar

  const contenido = (
    <>
      {paso === PASO_FOTOS && (
        <PasoFotos
          fotos={estado.fotos}
          error={errores.fotos}
          alAgregar={asistente.agregarFotos}
          alQuitar={asistente.quitarFoto}
          alOrdenar={asistente.ordenarFotos}
          alReintentar={asistente.reintentarFoto}
        />
      )}
      {paso === PASO_DATOS && (
        <PasoDatos estado={estado} errores={errores} lugar={lugar} lugaresVerificados={lugaresVerificados} cambiar={cambiar} alElegirLugar={alElegirLugar} />
      )}
      {paso === PASO_ENTRADAS && <PasoEntradas estado={estado} errores={errores} cambiar={cambiar} />}
      {paso === PASO_REVISION && (
        <PasoRevision estado={estado} lugar={lugar} eventoId={asistente.borradorId} ahora={new Date()} alIrAPaso={asistente.irAPaso} edicion={edicion} />
      )}
    </>
  )

  return (
    <div className="ui-pagina ae">
      <CabeceraPagina titulo={edicion ? T.editar : T.crear} volverA={PANEL} volverTexto={T.volver} acciones={
        !edicion && guardado !== 'idle' ? (
          <span className="ae-guardado" role="status" data-estado={guardado}>
            {guardado === 'guardando' ? T.guardando : guardado === 'guardado' ? <><Icono nombre="check" /> {T.guardado}</> : T.errorGuardado}
          </span>
        ) : null
      } />

      <nav aria-label={T.pasos} className="ae-pasos">
        <Pasos pasos={PASOS} actual={paso - 1} />
        {edicion && (
          <div className="ae-pasos__saltos" role="group" aria-label={T.pasos}>
            {PASOS.map((p, i) => (
              <button key={p.id} type="button" className="ae-enlace" aria-current={paso === i + 1 ? 'step' : undefined} onClick={() => asistente.irAPaso(i + 1)}>
                {p.etiqueta}
              </button>
            ))}
          </div>
        )}
      </nav>

      {asistente.errorAccion && <Alerta variante="error">{asistente.errorAccion}</Alerta>}

      <div className={`ae-cuerpo${conLateral ? ' ae-cuerpo--con-lateral' : ''}`}>
        <div className="ae-principal">{contenido}</div>
        {conLateral && (
          <aside className="ae-lateral" aria-label="Vista previa">
            <EventoCard evento={vistaPrevia} />
          </aside>
        )}
      </div>

      <div className="ae-barra ui-vidrio">
        <Boton variante="secundario" onClick={asistente.atras} disabled={paso === PASO_FOTOS || asistente.ocupado}>
          {T.atras}
        </Boton>
        {edicion && !ultimo && (
          <Boton variante="secundario" onClick={accionFinal} disabled={asistente.ocupado}>
            {textoFinal}
          </Boton>
        )}
        {ultimo ? (
          <Boton variante="primario" onClick={accionFinal} disabled={asistente.ocupado} aria-busy={asistente.ocupado || undefined}>
            {textoFinal}
          </Boton>
        ) : (
          <Boton variante="primario" onClick={asistente.siguiente} disabled={asistente.ocupado}>
            {T.siguiente}
          </Boton>
        )}
      </div>
    </div>
  )
}

export default AsistenteEvento
