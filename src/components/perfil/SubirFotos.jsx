import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSubidaFotos } from '../../hooks/useSubidaFotos'
import { UserService } from '../../services/UserService'
import { fototecaTextos } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import CampoArchivo from '../ui/CampoArchivo'
import HojaDialogo from '../ui/HojaDialogo'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.subir
const LEYENDA_MAXIMA = 140

/**
 * Hoja "Agregar fotos": selección múltiple (JPG, PNG, WebP), leyenda opcional por foto, aviso de quiénes las ven
 * (la audiencia de la actividad) y subida en cola con una barra de progreso por archivo. Nunca deja elegir más
 * fotos que los `lugares` libres. Si todas suben, avisa, `onSubidas()` refresca la Fototeca y la hoja se cierra;
 * si alguna falla, queda en su fila con el motivo y se puede reintentar. Un único botón primario: "Subir".
 */
function SubirFotos({ lugares, onSubidas, onCerrar }) {
  const { avisar } = useToast()
  const { items, subiendo, elegir, ponerLeyenda, quitar, subir, cancelar } = useSubidaFotos({ lugares })
  const [audiencia, setAudiencia] = useState(null)
  const [recorte, setRecorte] = useState(null)

  useEffect(() => {
    let vigente = true
    UserService.privacidad()
      .then((datos) => vigente && setAudiencia(datos?.audienciaActividad ?? null))
      .catch(() => {})
    return () => {
      vigente = false
    }
  }, [])

  const alElegir = (e) => {
    const elegidas = [...(e.target.files ?? [])]
    const sobran = elegir(elegidas)
    setRecorte(sobran > 0 ? { entran: elegidas.length - sobran } : null)
    e.target.value = ''
  }

  const alSubir = async () => {
    const { subidas, fallidas } = await subir()
    if (subidas > 0) await onSubidas?.()
    if (subidas > 0 && fallidas === 0) {
      avisar({ tipo: 'exito', texto: T.listo })
      onCerrar()
    }
  }

  const alCancelar = () => {
    if (subiendo) cancelar()
    else onCerrar()
  }

  const pendientes = items.filter((i) => i.estado !== 'listo')
  const libres = Math.max(0, lugares - pendientes.length)

  return (
    <HojaDialogo titulo={T.titulo} onCerrar={alCancelar}>
      <div className="perfil-subir">
        {audiencia && (
          <p className="perfil-subir__audiencia">
            {T.audiencia(T.audiencias[audiencia] ?? T.audiencias.AMIGOS)}{' '}
            <Link to="/configuracion/privacidad">{T.cambiarAudiencia}</Link>
          </p>
        )}
        <CampoArchivo
          etiqueta={T.campo}
          icono="subir"
          textoAccion={T.campo}
          ayuda={T.ayudaCampo}
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={subiendo || libres === 0}
          onChange={alElegir}
        />
        <p className="perfil-subir__lugares" role="status">
          {T.lugares(libres)}
        </p>
        {recorte && <p className="perfil-subir__aviso">{T.recortadas(recorte.entran)}</p>}
        {items.length > 0 && (
          <ul className="perfil-subir__lista">
            {items.map((item) => (
              <li key={item.id} className="perfil-subir__fila">
                <div className="perfil-subir__cabecera">
                  <span className="perfil-subir__nombre">{item.nombre}</span>
                  {item.estado !== 'subiendo' && item.estado !== 'listo' && (
                    <BotonCircular
                      etiqueta={`Quitar ${item.nombre}`}
                      icono="cerrar"
                      tamanio="sm"
                      className="ui-circular--plano"
                      onClick={() => quitar(item.id)}
                      disabled={subiendo}
                    />
                  )}
                </div>
                <Campo
                  etiqueta={T.leyenda}
                  value={item.leyenda}
                  maxLength={LEYENDA_MAXIMA}
                  onChange={(e) => ponerLeyenda(item.id, e.target.value)}
                  disabled={subiendo || item.estado === 'listo'}
                />
                {(item.estado === 'subiendo' || item.estado === 'listo') && (
                  <div
                    role="progressbar"
                    aria-label={T.progreso(item.nombre)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(item.progreso * 100)}
                    className="perfil-subir__barra"
                  >
                    <span style={{ width: `${Math.round(item.progreso * 100)}%` }} />
                  </div>
                )}
                {item.error && (
                  <p className="ui-campo-error" role="alert">
                    {item.error}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="perfil-subir__acciones">
          <Boton variante="fantasma" onClick={alCancelar}>
            {T.cancelar}
          </Boton>
          <Boton variante="primario" onClick={alSubir} disabled={subiendo || pendientes.length === 0}>
            {subiendo ? T.subiendo : T.subir}
          </Boton>
        </div>
      </div>
    </HojaDialogo>
  )
}

export default SubirFotos
