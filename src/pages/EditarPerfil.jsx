import { useState, useContext } from 'react'
import { ModalContext } from '../context/ModalContext'
import { useAuth } from '../hooks/useAuth'
import { UserService } from '../services/UserService'
import { useConfirmar } from '../components/feedback/Confirmar'
import ProfilePicModal from '../components/ProfilePicModal.jsx'
import BioPerfil from '../components/perfil/BioPerfil'
import NombreUsuario from '../components/ui/NombreUsuario'
import Avatar from '../components/ui/Avatar'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Campo from '../components/ui/Campo'
import Boton from '../components/ui/Boton'
import Spinner from '../components/ui/Spinner'
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios'
import '../css/paginas/configuracion.css'
import '../css/paginas/perfil.css'
import { TEXTOS } from '../utils/textos';

/** Tope de la bio (el servidor valida lo mismo). */
const MAX_BIO = 160

function EditarPerfil() {
  const { usuario, actualizarUsuario, actualizarFotoPerfil } = useAuth()
  const { showModal } = useContext(ModalContext)
  const confirmar = useConfirmar()
  const [nombre, setNombre] = useState(usuario?.nombre || '')
  const [apellido, setApellido] = useState(usuario?.apellido || '')
  const [email, setEmail] = useState(usuario?.email || '')
  const [bio, setBio] = useState(usuario?.bio || '')
  const [guardando, setGuardando] = useState(false)
  const [recorteAbierto, setRecorteAbierto] = useState(false)
  const [foto, setFoto] = useState({ version: 0, ocupada: false })

  const tieneFoto = Boolean(urlFotoUsuario(usuario))
  const nombreCompleto = nombreVisible({ nombre, apellido, username: usuario?.username })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (guardando || !usuario?.id) return

    setGuardando(true)
    try {
      const actualizado = await UserService.actualizarUsuario(usuario.id, {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        email: email.trim(),
        bio: bio.trim(),
      })
      actualizarUsuario(actualizado)
      showModal('Perfil Actualizado', 'Tu información personal ha sido guardada correctamente.', 'success')
    } catch (error) {
      // Se conservan los valores escritos para que el usuario pueda corregirlos
      showModal(TEXTOS.errorTitulo, error.message || 'No se pudo guardar tu información.', 'error')
    } finally {
      setGuardando(false)
    }
  }

  const alElegirFoto = async (archivo) => {
    setRecorteAbierto(false)
    setFoto((f) => ({ ...f, ocupada: true }))
    const resultado = await actualizarFotoPerfil(archivo)
    setFoto((f) => ({ version: resultado?.exito ? f.version + 1 : f.version, ocupada: false }))
    if (resultado?.exito) showModal('Foto actualizada', 'Tu foto de perfil ha sido cambiada.', 'success')
    else showModal(TEXTOS.errorTitulo, resultado?.mensaje || 'No se pudo actualizar la foto de perfil.', 'error')
  }

  const quitarFoto = async () => {
    const acepto = await confirmar({
      titulo: 'Quitar foto de perfil',
      mensaje: 'Vas a volver a mostrar tus iniciales en lugar de la foto. ¿Querés continuar?',
      textoConfirmar: 'Quitar',
      destructivo: true,
    })
    if (!acepto) return
    setFoto((f) => ({ ...f, ocupada: true }))
    try {
      await UserService.quitarFotoPerfil(usuario.id)
      actualizarUsuario({ ...usuario, fotoPerfil: '' })
      showModal('Foto quitada', 'Volvimos a mostrar tus iniciales.', 'success')
    } catch (error) {
      showModal(TEXTOS.errorTitulo, error.message || 'No se pudo quitar la foto de perfil.', 'error')
    } finally {
      setFoto((f) => ({ ...f, ocupada: false }))
    }
  }

  const srcFoto = tieneFoto ? `${urlFotoUsuario(usuario)}?v=${foto.version}` : undefined

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Editar información personal"
        subtitulo="Estos datos se usan en tus compras y en tu perfil."
        volverA="/configuracion"
        volverTexto="Volver a configuración"
      />

      <section className="editar-foto" aria-label="Foto de perfil">
        <Avatar src={srcFoto} nombre={nombreCompleto} tamanio="xl" />
        <div className="editar-foto__acciones">
          <Boton variante="secundario" onClick={() => setRecorteAbierto(true)} disabled={foto.ocupada}>
            Cambiar foto
          </Boton>
          {tieneFoto && (
            <Boton variante="secundario" onClick={quitarFoto} disabled={foto.ocupada}>
              Quitar foto
            </Boton>
          )}
          <p className="editar-foto__ayuda">JPG, PNG o WebP de hasta 5 MB.</p>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="ui-formulario">
        <Campo etiqueta="Nombre" id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="given-name" />
        <Campo etiqueta="Apellido" id="apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} required autoComplete="family-name" />
        <Campo etiqueta="Correo electrónico" id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />

        <div className="editar-bio">
          <Campo
            as="textarea"
            etiqueta="Bio"
            id="bio"
            rows={3}
            value={bio}
            maxLength={MAX_BIO}
            onChange={(e) => setBio(e.target.value.slice(0, MAX_BIO))}
            aria-describedby="bio-contador"
            placeholder="Contá algo sobre vos (máx. 160 caracteres)"
          />
          <p id="bio-contador" className="editar-bio__contador" aria-live="polite">
            {bio.length}/{MAX_BIO}
          </p>
        </div>

        <div className="editar-previa" aria-label="Vista previa del perfil">
          <p className="editar-previa__titulo">Así se verá en tu perfil</p>
          <strong>{nombreCompleto}</strong>
          {usuario?.username && (
            <span className="editar-previa__usuario">
              <NombreUsuario verificado={usuario.verificado === true}>@{usuario.username}</NombreUsuario>
            </span>
          )}
          <BioPerfil bio={bio} />
        </div>

        <Boton variante="primario" type="submit" disabled={guardando} aria-busy={guardando || undefined}>
          {guardando && <Spinner decorativo tamanio="sm" />}
          Guardar cambios
        </Boton>
      </form>

      <ProfilePicModal isOpen={recorteAbierto} onClose={() => setRecorteAbierto(false)} onSelect={alElegirFoto} predefinedPics={[]} />
    </div>
  )
}

export default EditarPerfil
