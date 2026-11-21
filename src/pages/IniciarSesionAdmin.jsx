import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ModalContext } from '../context/ModalContext';
import TarjetaAuth from '../components/ui/TarjetaAuth';
import Campo from '../components/ui/Campo';
import CampoContrasena from '../components/ui/CampoContrasena';
import Boton from '../components/ui/Boton';
import Spinner from '../components/ui/Spinner';
import '../css/paginas/auth.css';

function IniciarSesionAdmin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [errores, setErrores] = useState({});
    const [cargando, setCargando] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();
    const { showModal } = useContext(ModalContext);

    const handleSubmit = async (event) => {
        event.preventDefault();
        const encontrados = {};
        if (!username.trim()) encontrados.username = 'Ingresá tu usuario.';
        if (!password) encontrados.password = 'Ingresá tu contraseña.';
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) return;

        setCargando(true);

        try {
            const resultado = await login(username, password);

            if (resultado.exito) {
                navigate("/vista-admin-boliche");
            } else {
                showModal("Acceso denegado", resultado.mensaje || "Usuario o contraseña incorrectos", "error");
            }
        } catch {
            showModal("Error", "Error al intentar iniciar sesión", "error");
        }

        setCargando(false);
    };

    return (
        <TarjetaAuth titulo="Acceso administrador" subtitulo="Panel de gestión de eventos.">
            <form className="ui-auth__formulario" onSubmit={handleSubmit} noValidate>
                <Campo etiquetaFlotante
                    etiqueta="Usuario"
                    icono="usuario"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    error={errores.username}
                />
                <CampoContrasena etiquetaFlotante
                    etiqueta="Contraseña"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errores.password}
                />
                <Boton variante="primario" type="submit" disabled={cargando} aria-busy={cargando || undefined}>
                    {cargando && <Spinner decorativo tamanio="sm" />}
                    {cargando ? 'Accediendo…' : 'Acceder'}
                </Boton>
            </form>
        </TarjetaAuth>
    );
}

export default IniciarSesionAdmin;
