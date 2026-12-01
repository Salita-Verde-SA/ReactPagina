import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import SelectorGeneros from '../components/asistente/SelectorGeneros'
import { useConfirmar } from '../components/feedback/Confirmar'
import { useToast } from '../components/feedback/Toast'
import FilaVideoLugar from '../components/lugar/FilaVideoLugar'
import EditorFoto from '../components/perfil/EditorFoto'
import Alerta from '../components/ui/Alerta'
import AsaArrastre from '../components/ui/AsaArrastre'
import Boton from '../components/ui/Boton'
import BotonCircular from '../components/ui/BotonCircular'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Campo from '../components/ui/Campo'
import EstadoVacio from '../components/ui/EstadoVacio'
import Icono from '../components/ui/Icono'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import Spinner from '../components/ui/Spinner'
import { useReordenable } from '../hooks/useReordenable'
import {
  actualizarLugar,
  obtenerLugar,
  ordenarFotosLugar,
  quitarFotoLugar,
  quitarLogoLugar,
  subirFotoLugar,
  subirLogoLugar,
} from '../services/lugaresService'
import { lugaresData, TIPOS_LUGAR } from '../utils/catalogos'
import { LUGAR_LOGO, LUGAR_PORTADA } from '../utils/formatosFoto'
import { urlImagenLugar } from '../utils/imagenes'
import { LOCALIDADES } from '../utils/localidades'
import { cuerpoLugar } from '../utils/lugarFormulario'
import { moverIndice } from '../utils/reordenar'
import { editarLugarTextos as T, textoDeError } from '../utils/textos'
import '../css/paginas/asistenteEvento.css'
import '../css/paginas/editarLugar.css'

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MAX_FOTOS = 8
const etiquetaTipo = (tipo) => lugaresData.find((l) => l.tipoLugar === tipo)?.alt || tipo

const formularioDe = (lugar) => ({
  nombre: lugar.nombre ?? '',
  direccion: lugar.direccion ?? '',
  localidad: lugar.localidad ?? '',
  tipo: lugar.tipo ?? '',
  descripcion: lugar.descripcion ?? '',
  generos: lugar.generos ?? [],
  capacidad: lugar.capacidad ?? '',
  telefono: lugar.telefono ?? '',
  email: lugar.email ?? '',
  sitioWeb: lugar.sitioWeb ?? '',
  horarios: DIAS.map((dia) => lugar.horarios?.find((h) => h.dia === dia) ?? { dia, apertura: '', cierre: '' }),
})

/**
 * Página del lugar del gerente (`/gerente/lugares/:id`): identidad con logo circular, géneros por defecto, fotos 16:10
 * ordenables, video, ubicación con su estado, horarios y contacto. Logo y fotos suben al elegirlas (por el editor); lo
 * demás se guarda con "Guardar cambios".
 */
function EditarLugar() {
  const { id } = useParams()
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const [lugar, setLugar] = useState(null)
  const [form, setForm] = useState(null)
  const [error, setError] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [editor, setEditor] = useState(null) // { tipo: 'logo' | 'foto', archivo }
  const [subiendo, setSubiendo] = useState(false)
  const entradaLogo = useRef(null)
  const entradaFotos = useRef(null)

  useEffect(() => {
    const controlador = new AbortController()
    obtenerLugar(id, { signal: controlador.signal })
      .then((datos) => {
        setLugar(datos)
        setForm(formularioDe(datos))
      })
      .catch((e) => e?.name !== 'AbortError' && setError({ noEncontrado: e?.status === 404 || e?.status === 403, mensaje: textoDeError(e, T.errorCarga) }))
    return () => controlador.abort()
  }, [id])

  const poner = useCallback((cambios) => setForm((f) => ({ ...f, ...cambios })), [])
  const aplicarRespuesta = (datos) => setLugar((l) => ({ ...l, ...datos }))
  const fotos = lugar?.fotos ?? []

  const reordenar = useReordenable({
    cantidad: fotos.length,
    alMover: (desde, hasta) => ordenar(moverIndice(fotos, desde, hasta), hasta),
  })

  async function ordenar(nuevas, posicion) {
    const antes = fotos
    setLugar((l) => ({ ...l, fotos: nuevas }))
    reordenar.anunciar(T.fotoMovida(posicion + 1, nuevas.length))
    try {
      aplicarRespuesta(await ordenarFotosLugar(id, nuevas))
    } catch (e) {
      setLugar((l) => ({ ...l, fotos: antes }))
      setErrorAccion(textoDeError(e, T.errorOrden))
    }
  }

  const confirmarEditor = async ({ archivo }) => {
    const tipo = editor.tipo
    setSubiendo(true)
    setErrorAccion('')
    try {
      // si falla, el error sube al editor: muestra el motivo y queda abierto
      aplicarRespuesta(tipo === 'logo' ? await subirLogoLugar(id, archivo) : await subirFotoLugar(id, archivo))
      avisar({ texto: tipo === 'logo' ? T.logoListo : T.fotoLista, tipo: 'exito' })
      setEditor(null)
    } finally {
      setSubiendo(false)
    }
  }

  const quitarLogo = async () => {
    if (!(await confirmar({ titulo: T.quitarLogoTitulo, mensaje: T.quitarLogoMensaje, textoConfirmar: T.quitar, destructivo: true }))) return
    try {
      aplicarRespuesta(await quitarLogoLugar(id))
      setLugar((l) => ({ ...l, logo: null }))
    } catch (e) {
      setErrorAccion(textoDeError(e, T.errorQuitar))
    }
  }

  const quitarFoto = async (nombre, numero) => {
    if (!(await confirmar({ titulo: T.quitarFotoTitulo, mensaje: T.quitarFotoMensaje, textoConfirmar: T.quitar, destructivo: true }))) return
    try {
      aplicarRespuesta(await quitarFotoLugar(id, nombre))
      reordenar.anunciar(T.fotoQuitada(numero))
    } catch (e) {
      setErrorAccion(textoDeError(e, T.errorQuitar))
    }
  }

  const guardar = async (evento) => {
    evento.preventDefault()
    if (guardando) return
    if (!form.nombre.trim() || !form.localidad || !form.tipo) {
      setErrorAccion(T.faltan)
      return
    }
    setGuardando(true)
    setErrorAccion('')
    try {
      const guardado = await actualizarLugar(id, cuerpoLugar(lugar, form))
      aplicarRespuesta(guardado)
      avisar({ texto: T.guardado, tipo: 'exito' })
    } catch (e) {
      setErrorAccion(textoDeError(e, T.errorGuardar))
    } finally {
      setGuardando(false)
    }
  }

  if (error) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <CabeceraPagina titulo={T.titulo} volverA="/vista-admin-boliche" volverTexto={T.volver} />
        <div role="alert">
          <EstadoVacio icono="alerta" texto={error.noEncontrado ? T.noExiste : error.mensaje} accion={{ texto: T.volver, to: '/vista-admin-boliche', variante: 'secundario' }} />
        </div>
      </div>
    )
  }
  if (!lugar || !form) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <Spinner etiqueta={T.cargando} mostrarEtiqueta />
      </div>
    )
  }

  const logo = urlImagenLugar(lugar.logo)
  const verificada = Boolean(lugar.ubicacionVerificada)

  return (
    <div className="ui-pagina ui-pagina--estrecha editar-lugar">
      <CabeceraPagina titulo={lugar.nombre || T.titulo} subtitulo={lugar.verificado ? T.verificado : T.pendiente} volverA="/vista-admin-boliche" volverTexto={T.volver} />
      {errorAccion && <Alerta variante="error">{errorAccion}</Alerta>}

      <form className="editar-lugar__form" onSubmit={guardar} noValidate>
        <section className="ae-paso" aria-labelledby="el-identidad">
          <SeccionCabecera id="el-identidad" titulo={T.identidad} />
          <div className="editar-lugar__logo">
            <span className="editar-lugar__disco">{logo ? <img src={logo} alt={`Logo de ${lugar.nombre}`} /> : <Icono nombre={lugar.tipo || 'pin'} tamanio={32} />}</span>
            <div className="editar-lugar__logo-acciones">
              <input
                ref={entradaLogo}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                aria-label={T.elegirLogo}
                onChange={(e) => {
                  const archivo = e.target.files?.[0]
                  if (archivo) setEditor({ tipo: 'logo', archivo })
                  e.target.value = ''
                }}
              />
              <Boton variante="secundario" onClick={() => entradaLogo.current?.click()} disabled={subiendo}>
                {logo ? T.cambiarLogo : T.elegirLogo}
              </Boton>
              {logo && (
                <Boton variante="fantasma" onClick={quitarLogo}>
                  {T.quitarLogo}
                </Boton>
              )}
              <p className="ae-ayuda">{T.logoAyuda}</p>
            </div>
          </div>
          <Campo etiqueta={T.nombre} id="lugar-nombre" value={form.nombre} maxLength={120} onChange={(e) => poner({ nombre: e.target.value })} />
          <Campo etiqueta={T.tipo} id="lugar-tipo" as="select" value={form.tipo} onChange={(e) => poner({ tipo: e.target.value, generos: form.generos })}>
            {TIPOS_LUGAR.map((t) => (
              <option key={t} value={t}>
                {etiquetaTipo(t)}
              </option>
            ))}
          </Campo>
          <Campo etiqueta={T.descripcion} id="lugar-descripcion" as="textarea" rows={4} maxLength={2000} value={form.descripcion} onChange={(e) => poner({ descripcion: e.target.value })} />
        </section>

        <section className="ae-paso" aria-labelledby="el-generos">
          <SeccionCabecera id="el-generos" titulo={T.generos} subtitulo={T.generosAyuda} />
          <SelectorGeneros tipoLugar={form.tipo} valor={form.generos} onCambio={(generos) => poner({ generos })} id="lugar-generos" />
        </section>

        <section className="ae-paso" aria-labelledby="el-fotos">
          <SeccionCabecera id="el-fotos" titulo={T.fotos} subtitulo={T.fotosAyuda} />
          <ol className="ae-tira__lista" aria-label={T.fotos}>
            {fotos.map((nombre, i) => (
              <li key={nombre} className="ae-foto" ref={reordenar.refFila(i)} {...reordenar.estadoFila(i)}>
                <span className="ae-foto__miniatura editar-lugar__miniatura">{urlImagenLugar(nombre) && <img src={urlImagenLugar(nombre)} alt="" loading="lazy" />}</span>
                <span className="ae-foto__texto">
                  <strong>{T.fotoN(i + 1)}</strong>
                </span>
                <span className="ae-foto__acciones">
                  <AsaArrastre etiqueta={T.reordenar(i + 1)} {...reordenar.propsAsa(i)} />
                  <BotonCircular etiqueta={T.subir(i + 1)} icono="arriba" tamanio="sm" className="ui-circular--plano" disabled={i === 0} onClick={() => ordenar(moverIndice(fotos, i, i - 1), i - 1)} />
                  <BotonCircular etiqueta={T.bajar(i + 1)} icono="abajo" tamanio="sm" className="ui-circular--plano" disabled={i === fotos.length - 1} onClick={() => ordenar(moverIndice(fotos, i, i + 1), i + 1)} />
                  <BotonCircular etiqueta={T.quitarFoto(i + 1)} icono="papelera" tamanio="sm" className="ui-circular--plano" onClick={() => quitarFoto(nombre, i + 1)} />
                </span>
              </li>
            ))}
          </ol>
          <input
            ref={entradaFotos}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            aria-label={T.agregarFoto}
            onChange={(e) => {
              const archivo = e.target.files?.[0]
              if (archivo) setEditor({ tipo: 'foto', archivo })
              e.target.value = ''
            }}
          />
          <div className="ae-fotos-pie">
            <Boton variante="secundario" disabled={fotos.length >= MAX_FOTOS || subiendo} onClick={() => entradaFotos.current?.click()}>
              <Icono nombre="mas" /> {T.agregarFoto}
            </Boton>
            <span className="ae-contador">{fotos.length >= MAX_FOTOS ? T.maximoFotos : T.contadorFotos(fotos.length)}</span>
          </div>
          <p role="status" aria-live="polite" className="solo-lectores">
            {reordenar.anuncio}
          </p>
        </section>

        <section className="ae-paso" aria-labelledby="el-video">
          <SeccionCabecera id="el-video" titulo={T.video} />
          <FilaVideoLugar lugar={lugar} onCambio={(actualizado) => setLugar((l) => ({ ...l, ...actualizado }))} />
        </section>

        <section className="ae-paso" aria-labelledby="el-ubicacion">
          <SeccionCabecera id="el-ubicacion" titulo={T.ubicacion} />
          <p className="ae-ubicacion__dato">
            <span className={`ae-sello${verificada ? ' ae-sello--ok' : ''}`}>{verificada ? T.ubicacionVerificada : T.ubicacionPendiente}</span>
          </p>
          <Campo etiqueta={T.direccion} id="lugar-direccion" value={form.direccion} maxLength={200} onChange={(e) => poner({ direccion: e.target.value })} />
          <Campo etiqueta={T.localidad} id="lugar-localidad" as="select" value={form.localidad} onChange={(e) => poner({ localidad: e.target.value })}>
            {LOCALIDADES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </Campo>
          <p className="ae-ayuda">{T.avisoReverificar}</p>
        </section>

        <section className="ae-paso" aria-labelledby="el-horarios">
          <SeccionCabecera id="el-horarios" titulo={T.horarios} subtitulo={T.horariosAyuda} />
          <ul className="editar-lugar__horarios">
            {form.horarios.map((h, i) => (
              <li key={h.dia}>
                <span>{h.dia}</span>
                <Campo etiqueta={`${T.apertura} (${h.dia})`} type="time" value={h.apertura ?? ''} onChange={(e) => poner({ horarios: form.horarios.map((x, j) => (j === i ? { ...x, apertura: e.target.value } : x)) })} />
                <Campo etiqueta={`${T.cierre} (${h.dia})`} type="time" value={h.cierre ?? ''} onChange={(e) => poner({ horarios: form.horarios.map((x, j) => (j === i ? { ...x, cierre: e.target.value } : x)) })} />
              </li>
            ))}
          </ul>
        </section>

        <section className="ae-paso" aria-labelledby="el-contacto">
          <SeccionCabecera id="el-contacto" titulo={T.contacto} />
          <Campo etiqueta={T.telefono} id="lugar-telefono" type="tel" maxLength={40} value={form.telefono} onChange={(e) => poner({ telefono: e.target.value })} />
          <Campo etiqueta={T.email} id="lugar-email" type="email" maxLength={120} value={form.email} onChange={(e) => poner({ email: e.target.value })} />
          <Campo etiqueta={T.sitioWeb} id="lugar-sitio" maxLength={200} value={form.sitioWeb} onChange={(e) => poner({ sitioWeb: e.target.value })} />
          <Campo etiqueta={T.capacidad} id="lugar-capacidad" type="number" min="1" value={form.capacidad} onChange={(e) => poner({ capacidad: e.target.value })} />
        </section>

        <div className="editar-lugar__acciones">
          <Boton variante="primario" type="submit" disabled={guardando} aria-busy={guardando || undefined}>
            {guardando ? <Spinner decorativo tamanio="sm" /> : <Icono nombre="guardar" />} {T.guardarCambios}
          </Boton>
        </div>
      </form>

      {editor && (
        <EditorFoto
          fuente={editor.archivo}
          nombre={editor.archivo.name}
          formato={editor.tipo === 'logo' ? LUGAR_LOGO : LUGAR_PORTADA}
          titulo={editor.tipo === 'logo' ? T.editorLogo : T.editorFoto}
          accion={T.usarFoto}
          permitirSaltar
          onConfirmar={confirmarEditor}
          onCerrar={() => setEditor(null)}
        />
      )}
    </div>
  )
}

export default EditarLugar
