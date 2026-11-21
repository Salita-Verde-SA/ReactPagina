import { useState, useContext } from 'react'
import { ModalContext } from '../context/ModalContext'
import { useAuth } from '../context/AuthContext'
import { UserService } from '../services/UserService'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Campo from '../components/ui/Campo'
import Boton from '../components/ui/Boton'
import Spinner from '../components/ui/Spinner'
import '../css/paginas/configuracion.css'

function EditarPerfil() {
  const { usuario, actualizarUsuario } = useAuth()
  const { showModal } = useContext(ModalContext)
  const [nombre, setNombre] = useState(usuario?.nombre || '')
  const [apellido, setApellido] = useState(usuario?.apellido || '')
  const [email, setEmail] = useState(usuario?.email || '')
  const [guardando, setGuardando] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (guardando || !usuario?.id) return

    setGuardando(true)
    try {
      const actualizado = await UserService.actualizarUsuario(usuario.id, {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim(),
      })
      actualizarUsuario(actualizado)
      showModal('Perfil Actualizado', 'Tu información personal ha sido guardada correctamente.', 'success')
    } catch (error) {
      // Se conservan los valores escritos para que el usuario pueda corregirlos
      showModal('Error', error.message || 'No se pudo guardar tu información.', 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Editar información personal"
        subtitulo="Estos datos se usan en tus compras y en tu perfil."
        volverA="/configuracion"
        volverTexto="Volver a Configuración"
      />

      <form onSubmit={handleSubmit} className="ui-formulario">
        <Campo etiqueta="Nombre" id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="given-name" />
        <Campo etiqueta="Apellido" id="apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} required autoComplete="family-name" />
        <Campo etiqueta="Correo electrónico" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        <Boton variante="primario" type="submit" disabled={guardando} aria-busy={guardando || undefined}>
          {guardando && <Spinner decorativo tamanio="sm" />}
          Guardar cambios
        </Boton>
      </form>
    </div>
  )
}

export default EditarPerfil
