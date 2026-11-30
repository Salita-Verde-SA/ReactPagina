import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ModalContext } from '../context/ModalContext';
import TarjetaAuth from '../components/ui/TarjetaAuth';
import Campo from '../components/ui/Campo';
import CampoContrasena from '../components/ui/CampoContrasena';
import BotonSalida from '../components/ui/BotonSalida';
import '../css/paginas/auth.css';
import { TEXTOS } from '../utils/textos';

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
            showModal(TEXTOS.errorTitulo, "Error al intentar iniciar sesión", "error");
        }

        setCargando(false);
    };

    return (
        <TarjetaAuth soloLogo titulo="Acceso administrador">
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
                <BotonSalida type="submit" cargando={cargando} textoCargando="Accediendo…">Acceder</BotonSalida>
            </form>
        </TarjetaAuth>
    );
}

export default IniciarSesionAdmin;
