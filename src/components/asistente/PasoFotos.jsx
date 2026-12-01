import { useRef, useState } from 'react'
import { useReordenable } from '../../hooks/useReordenable'
import { MAX_FOTOS } from '../../utils/asistenteEvento'
import { EVENTO_PORTADA } from '../../utils/formatosFoto'
import { urlObjetoImagen } from '../../utils/imagenes'
import { moverIndice } from '../../utils/reordenar'
import { asistenteEvento } from '../../utils/textos'
import EditorFoto from '../perfil/EditorFoto'
import Alerta from '../ui/Alerta'
import AsaArrastre from '../ui/AsaArrastre'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Icono from '../ui/Icono'
import Spinner from '../ui/Spinner'

const T = asistenteEvento.fotos
let contador = 0

/** Fuente de la miniatura: la vista local mientras sube o el objeto del servidor. */
const fuenteDe = (foto) => foto.vista || urlObjetoImagen(foto.nombre) || ''

/**
 * Paso 1: la "mesa de luz". La portada se ve grande (4:5) con su insignia y, al lado, la tira de fotos en el orden en que
 * se van a mostrar: se reordenan arrastrando el asa o con los botones Subir y Bajar (cada cambio se anuncia en una
 * región `aria-live`). Al elegir archivos se abre el editor en lote con el formato de portada de evento; cada foto
 * confirmada empieza a subir en el momento, con su barra de progreso.
 */
function PasoFotos({ fotos, error, alAgregar, alQuitar, alOrdenar, alReintentar }) {
  const entrada = useRef(null)
  const [lote, setLote] = useState(null) // [{ id, nombre, archivo, editada }]
  const subidas = fotos.filter((f) => f.estado === 'lista')
  const llenas = fotos.length >= MAX_FOTOS
  const reordenar = useReordenable({
    cantidad: subidas.length,
    alMover: (desde, hasta) => {
      const nombres = moverIndice(subidas.map((f) => f.nombre), desde, hasta)
      reordenar.anunciar(T.movida(hasta + 1, subidas.length))
      alOrdenar(nombres)
    },
  })

  const elegir = (archivos) => {
    const lugar = Math.max(0, MAX_FOTOS - fotos.length - (lote?.length ?? 0))
    const nuevos = archivos.slice(0, lugar).map((archivo) => ({ id: `lote-${(contador += 1)}`, nombre: archivo.name, archivo, editada: false }))
    if (nuevos.length === 0) return
    setLote((actual) => [...(actual ?? []), ...nuevos])
  }

  const moverCon = (indice, delta) => {
    const destino = indice + delta
    if (destino < 0 || destino >= subidas.length) return
    const nombres = moverIndice(subidas.map((f) => f.nombre), indice, destino)
    reordenar.anunciar(T.movida(destino + 1, subidas.length))
    alOrdenar(nombres)
  }

  const quitar = (foto, numero) => {
    reordenar.anunciar(T.quitada)
    alQuitar(foto, numero)
  }

  const porEditar = lote?.find((i) => !i.editada)
  const cerrarEditor = () => setLote(null)
  const confirmarEdicion = async ({ archivo }) => {
    alAgregar([archivo])
    const quedan = lote.filter((i) => i.id !== porEditar.id && !i.editada)
    setLote(quedan.length === 0 ? null : lote.map((i) => (i.id === porEditar.id ? { ...i, editada: true } : i)))
  }

  const portada = subidas[0] ?? fotos[0]

  return (
    <section className="ae-paso" aria-labelledby="ae-fotos-titulo">
      <header className="ae-paso__cabecera">
        <h2 id="ae-fotos-titulo">{T.titulo}</h2>
        <p>{T.ayuda}</p>
      </header>

      <input
        ref={entrada}
        type="file"
        hidden
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label={T.agregar}
        onChange={(e) => {
          elegir([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />

      {fotos.length === 0 ? (
        <button type="button" className="ae-vacio" onClick={() => entrada.current?.click()}>
          <Icono nombre="imagen" tamanio={32} />
          <strong>{T.vacioTitulo}</strong>
          <span>{T.vacioTexto}</span>
          <span className="ui-boton ui-boton--primario" aria-hidden="true">
            <Icono nombre="mas" /> {T.agregar}
          </span>
        </button>
      ) : (
        <div className="ae-mesa">
          <figure className="ae-portada">
            {portada && fuenteDe(portada) ? <img src={fuenteDe(portada)} alt={T.vistaPrevia(1)} /> : <span className="ae-portada__vacia" aria-hidden="true" />}
            <figcaption className="ae-insignia">{T.portada}</figcaption>
          </figure>

          <div className="ae-tira">
            <ol className="ae-tira__lista" aria-label={T.lista}>
              {fotos.map((foto, i) => {
                const indiceSubida = subidas.indexOf(foto)
                const esLista = foto.estado === 'lista'
                return (
                  <li
                    key={foto.id ?? foto.nombre}
                    className="ae-foto"
                    data-estado={foto.estado}
                    ref={esLista ? reordenar.refFila(indiceSubida) : undefined}
                    {...(esLista ? reordenar.estadoFila(indiceSubida) : {})}
                  >
                    <span className="ae-foto__miniatura">
                      {fuenteDe(foto) ? <img src={fuenteDe(foto)} alt="" loading="lazy" /> : null}
                      {foto.estado === 'subiendo' && (
                        <span className="ae-foto__progreso" role="progressbar" aria-label={T.subiendo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((foto.progreso ?? 0) * 100)}>
                          <span style={{ width: `${Math.round((foto.progreso ?? 0) * 100)}%` }} />
                        </span>
                      )}
                    </span>
                    <span className="ae-foto__texto">
                      <strong>{T.fotoN(i + 1)}</strong>
                      {i === 0 && esLista && <span className="ae-foto__portada">{T.portada}</span>}
                      {foto.estado === 'subiendo' && (
                        <span className="ae-foto__estado">
                          <Spinner decorativo tamanio="sm" /> {T.subiendo}
                        </span>
                      )}
                      {foto.estado === 'error' && <span className="ae-foto__error">{foto.error}</span>}
                    </span>
                    <span className="ae-foto__acciones">
                      {esLista && (
                        <>
                          <AsaArrastre etiqueta={T.reordenar(i + 1)} {...reordenar.propsAsa(indiceSubida)} />
                          <BotonCircular etiqueta={T.subir(i + 1)} icono="arriba" tamanio="sm" className="ui-circular--plano" disabled={indiceSubida === 0} onClick={() => moverCon(indiceSubida, -1)} />
                          <BotonCircular etiqueta={T.bajar(i + 1)} icono="abajo" tamanio="sm" className="ui-circular--plano" disabled={indiceSubida === subidas.length - 1} onClick={() => moverCon(indiceSubida, 1)} />
                        </>
                      )}
                      {foto.estado === 'error' && (
                        <Boton variante="secundario" onClick={() => alReintentar(foto.id)}>
                          {T.reintentar}
                        </Boton>
                      )}
                      {foto.estado !== 'subiendo' && (
                        <BotonCircular etiqueta={T.quitar(i + 1)} icono="papelera" tamanio="sm" className="ui-circular--plano" onClick={() => quitar(foto, i + 1)} />
                      )}
                    </span>
                  </li>
                )
              })}
            </ol>
            <p className="ae-ayuda">{T.ayudaOrden}</p>
          </div>
        </div>
      )}

      {fotos.length > 0 && (
        <div className="ae-fotos-pie">
          <Boton variante="secundario" disabled={llenas} onClick={() => entrada.current?.click()}>
            <Icono nombre="mas" /> {T.agregarMas}
          </Boton>
          <span className="ae-contador" aria-live="off">
            {llenas ? T.maximo : T.contador(fotos.length)}
          </span>
        </div>
      )}

      {error && (
        <Alerta variante="error" className="ae-error-fotos" id="campo-fotos">
          {error}
        </Alerta>
      )}
      <p role="status" aria-live="polite" className="solo-lectores">
        {reordenar.anuncio}
      </p>

      {porEditar && (
        <EditorFoto
          key={porEditar.id}
          fuente={porEditar.archivo}
          nombre={porEditar.nombre}
          formato={EVENTO_PORTADA}
          titulo={lote.length > 1 ? `${T.editorTitulo} ${lote.findIndex((i) => i.id === porEditar.id) + 1} de ${lote.length}` : T.editorTitulo}
          accion={T.editorAccion}
          permitirSaltar
          lote={lote.map(({ id, nombre, archivo }) => ({ id, nombre, archivo }))}
          indiceLote={lote.findIndex((i) => i.id === porEditar.id)}
          onAgregar={elegir}
          onConfirmar={confirmarEdicion}
          onCerrar={cerrarEditor}
        />
      )}
    </section>
  )
}

export default PasoFotos
