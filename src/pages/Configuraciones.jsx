import CabeceraPagina from '../components/ui/CabeceraPagina'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import FilaAccion from '../components/ui/FilaAccion'
import Boton from '../components/ui/Boton'
import '../css/paginas/configuracion.css'

const PROXIMAMENTE = 'Próximamente'

const GRUPOS = [
  {
    titulo: 'Cuenta',
    subtitulo: 'Tus datos y dónde salís.',
    filas: [
      { titulo: 'Editar información personal', texto: 'Nombre, apellido y correo', to: '/editar-perfil' },
      { titulo: 'Localidades', texto: 'Elegí tu localidad', to: '/localidades' },
    ],
  },
  {
    titulo: 'Preferencias',
    subtitulo: 'Cómo querés usar Rumble.',
    filas: [
      { titulo: 'Tus gustos', texto: 'Géneros, lugares y días que te interesan', to: '/gustos' },
      { titulo: 'Privacidad', texto: 'Quién te ve y quién ve a dónde vas', to: '/configuracion/privacidad' },
      { titulo: 'Personalización', texto: 'Qué aprende Rumble de lo que mirás y buscás', to: '/configuracion/personalizacion' },
      { titulo: 'Notificaciones', texto: PROXIMAMENTE, to: '/notificaciones-config' },
      { titulo: 'Idioma y región', texto: PROXIMAMENTE, to: '/idioma-region' },
    ],
  },
  {
    titulo: 'Pagos y compras',
    subtitulo: 'Tus entradas y formas de pago.',
    filas: [
      { titulo: 'Historial de compras', texto: PROXIMAMENTE, to: '/historial-compras' },
      { titulo: 'Formas de pago', texto: PROXIMAMENTE, to: '/editar-formas-pago' },
    ],
  },
  {
    titulo: 'Seguridad',
    subtitulo: 'Protegé tu cuenta.',
    filas: [
      { titulo: 'Cambiar contraseña', texto: 'Actualizá tu contraseña', to: '/cambiar-contrasena' },
      { titulo: 'Verificación en dos pasos', texto: PROXIMAMENTE, to: '/autenticacion-dos-factores' },
      { titulo: 'Dispositivos conectados', texto: PROXIMAMENTE, to: '/dispositivos-conectados' },
      { titulo: 'Política de privacidad', texto: 'Cómo cuidamos tus datos', to: '/politica-privacidad' },
    ],
  },
]

function Configuraciones() {
  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina titulo="Configuración" subtitulo="Administrá tu cuenta y tus preferencias." />

      {GRUPOS.map((grupo) => (
        <section key={grupo.titulo} className="ajustes-grupo" aria-labelledby={`grupo-${grupo.titulo}`}>
          <SeccionCabecera id={`grupo-${grupo.titulo}`} titulo={grupo.titulo} subtitulo={grupo.subtitulo} />
          <div className="ajustes-grupo__filas">
            {grupo.filas.map((fila) => (
              <FilaAccion key={fila.to} {...fila} />
            ))}
          </div>
        </section>
      ))}

      <div className="ajustes-baja">
        <Boton variante="peligro" to="/eliminar-cuenta">
          Dar de baja mi cuenta
        </Boton>
      </div>
    </div>
  )
}

export default Configuraciones
