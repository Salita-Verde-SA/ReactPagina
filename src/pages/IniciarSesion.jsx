import { useState, useContext } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { rutaRedireccionSegura } from '../utils/redireccion';
import { useAuth } from '../context/AuthContext';
import { ModalContext } from '../context/ModalContext';
import TarjetaAuth from '../components/ui/TarjetaAuth';
import Campo from '../components/ui/Campo';
import CampoContrasena from '../components/ui/CampoContrasena';
import Icono from '../components/ui/Icono';
import Boton from '../components/ui/Boton';
import Spinner from '../components/ui/Spinner';
import '../css/paginas/auth.css';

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
            showModal("Error", "Error al iniciar sesión", "error");
        }

        setCargando(false);
    };

    return (
        <TarjetaAuth
            titulo="Iniciar sesión"
            subtitulo="¡Hola de nuevo! Te estábamos esperando."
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
                <Link to="/recuperar-contrasena" className="ui-auth__enlace">Olvidé mi contraseña</Link>
                <Boton variante="primario" className="ui-boton--salida" type="submit" disabled={cargando} aria-busy={cargando || undefined}>
                    <span className="ui-boton__texto">
                        {cargando && <Spinner decorativo tamanio="sm" />}
                        {cargando ? 'Iniciando…' : 'Iniciar sesión'}
                    </span>
                    <span className="ui-boton__disco" aria-hidden="true"><Icono nombre="chevron" /></span>
                </Boton>
            </form>
        </TarjetaAuth>
    );
}

export default IniciarSesion;
