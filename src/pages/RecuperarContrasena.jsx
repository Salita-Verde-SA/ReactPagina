import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import TarjetaAuth from '../components/ui/TarjetaAuth';
import Campo from '../components/ui/Campo';
import BotonSalida from '../components/ui/BotonSalida';
import '../css/paginas/auth.css';

function RecuperarContrasena() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const [pasoEnviado, setPasoEnviado] = useState(false);
    const { showModal } = useContext(ModalContext);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!email.trim()) {
            setError('Ingresá tu correo electrónico.');
            return;
        }
        setError('');
        setCargando(true);

        await new Promise(resolve => setTimeout(resolve, 1500));

        if (email.toLowerCase() === "error@rumble.com") {
            showModal('Correo no encontrado', 'No se encontró una cuenta asociada a ese correo electrónico.', 'error');
        } else {
            setPasoEnviado(true);
        }

        setCargando(false);
    };

    const volver = <Link to="/login">Volver a iniciar sesión</Link>;

    if (pasoEnviado) {
        return (
            <TarjetaAuth soloLogo titulo="Correo enviado" pie={volver}>
                <p className="ui-auth__texto">
                    ¡Revisá tu bandeja de entrada! (y spam). Te enviamos un correo a <strong>{email}</strong> con las instrucciones para restablecer tu contraseña.
                </p>
            </TarjetaAuth>
        );
    }

    return (
        <TarjetaAuth soloLogo titulo="Recuperar contraseña" pie={volver}>
            <form className="ui-auth__formulario" onSubmit={handleSubmit} noValidate>
                <Campo etiquetaFlotante
                    etiqueta="Correo electrónico"
                    icono="correo"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={error}
                />
                <BotonSalida type="submit" cargando={cargando} textoCargando="Enviando…">Enviar enlace</BotonSalida>
            </form>
        </TarjetaAuth>
    );
}

export default RecuperarContrasena;
