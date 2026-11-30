import { useState, useContext } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { rutaRedireccionSegura } from '../utils/redireccion';
import { useAuth } from '../hooks/useAuth';
import { ModalContext } from '../context/ModalContext';
import TarjetaAuth from '../components/ui/TarjetaAuth';
import FondoVideoAuth from '../components/ui/FondoVideoAuth';

import Campo from '../components/ui/Campo';
import CampoContrasena from '../components/ui/CampoContrasena';
import BotonSalida from '../components/ui/BotonSalida';
import '../css/paginas/auth.css';
import { TEXTOS } from '../utils/textos';

function IniciarSesion() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [errores, setErrores] = useState({});
    const [cargando, setCargando] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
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
                navigate(rutaRedireccionSegura(searchParams.get('redirect')), { replace: true });
            } else {
                if (resultado.mensaje === "CUENTA_DESHABILITADA") {
                    showModal(
                        "Cuenta deshabilitada",
                        "Tu cuenta ha sido deshabilitada. Para reactivarla, contactá a rumbleempresa@gmail.com",
                        "warning"
                    );
                } else {
                    showModal("Error de inicio de sesión", resultado.mensaje, "error");
                }
            }
        } catch {
            showModal(TEXTOS.errorTitulo, "Error al iniciar sesión", "error");
        }

        setCargando(false);
    };

    return (
        <div className="ui-auth-escena">
        <FondoVideoAuth />
        <TarjetaAuth
            className="ui-auth--con-video"
            soloLogo
            titulo="Iniciar sesión"
            pie={<>¿No tenés cuenta? <Link to="/registro">Creá una</Link></>}
        >
            <form className="ui-auth__formulario" onSubmit={handleSubmit} noValidate>
                <Campo
                    etiquetaFlotante
                    etiqueta="Usuario"
                    icono="usuario"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    error={errores.username}
                />
                <CampoContrasena
                    etiquetaFlotante
                    etiqueta="Contraseña"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errores.password}
                />
                <BotonSalida type="submit" cargando={cargando} textoCargando="Iniciando…">Iniciar sesión</BotonSalida>
                <Link to="/recuperar-contrasena" className="ui-auth__enlace ui-auth__enlace--centro">Olvidé mi contraseña</Link>
            </form>
        </TarjetaAuth>
        </div>
    );
}

export default IniciarSesion;
