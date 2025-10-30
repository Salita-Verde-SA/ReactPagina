import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
// Importamos el ModalContext para las notificaciones
import { ModalContext } from '../App';
// ¡Importante! Reutilizamos el mismo CSS de IniciarSesion
import '../css/Login-and-Register/IniciarSesion.css'; 

function RecuperarContrasena() {
    const [email, setEmail] = useState('');
    const [cargando, setCargando] = useState(false);
    // Estado para mostrar el mensaje de éxito
    const [pasoEnviado, setPasoEnviado] = useState(false); 
    const { showModal } = useContext(ModalContext);

    const handleSubmit = async (event) => {
        event.preventDefault();
        
        if (!email) {
             showModal('Error', 'Por favor, ingresa un correo electrónico.', 'warning');
             return;
        }

        setCargando(true);

        // --- Simulación de llamada a la API ---
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Lógica de simulación:
        // (Puedes cambiar esto por tu lógica real de API)
        if (email.toLowerCase() === "error@rumble.com") {
            // Simula un correo no encontrado
            showModal('Correo no encontrado', 'No se encontró una cuenta asociada a ese correo electrónico.', 'error');
        } else {
            // Muestra el mensaje de éxito
            setPasoEnviado(true); 
        }

        setCargando(false);
    };

    return (
        <>
            <div className="fondo">
                {/* --- Header idéntico al de IniciarSesion --- */}
                <header className="login-header" id="headernone">
                    <div className="inicio-cuenta-header">
                        <Link to="/">
                            <img
                                className="logo-inicio-header"
                                src="/img/paletaenverde.png"
                                alt="Logo paleta"
                            />
                        </Link>
                        <Link to="/login">
                            <button className="login-btn white-btn">Iniciar sesión</button>
                        </Link>
                        <Link to="/registro">
                            <button className="register-btn dark-btn">Registrarse</button>
                        </Link>
                    </div>
                </header>

                {/* --- Contenedor idéntico al de IniciarSesion --- */}
                <div className="inicio">
                    <img
                        className="logo-inicio"
                        src="/img/paletaenverde.png"
                        alt="Logo paleta"
                    />
                    
                    {/* El formulario cambia según el estado 'pasoEnviado' */}
                    { !pasoEnviado ? (
                        // --- PASO 1: Formulario para ingresar correo ---
                        <form className="formulario" onSubmit={handleSubmit}>
                            <h1>Recuperar Contraseña</h1>
                            <p style={{color: '#444', fontSize: '14px', marginTop: '-10px', marginBottom: '20px', width: '90%', margin: '-10px auto 20px auto'}}>
                                Ingresa tu correo y te enviaremos un enlace para restablecerla.
                            </p>
                            
                            <input
                                className="input input-email" // Reutilizamos la clase
                                type="email"
                                placeholder="Correo electrónico"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            
                            <button type="submit" disabled={cargando}>
                                {cargando ? 'Enviando...' : 'Enviar enlace'}
                            </button>
                            
                            {/* Enlace para volver */}
                            <Link to="/login" style={{marginTop: '15px'}}>Volver a Iniciar Sesión</Link>
                        </form>
                    ) : (
                        // --- PASO 2: Mensaje de éxito ---
                        <div className="formulario" style={{paddingTop: '30px', paddingBottom: '30px'}}>
                            <h1>Correo Enviado</h1>
                            <p style={{color: '#333', fontSize: '15px', lineHeight: '1.5', width: '90%', margin: 'auto'}}>
                                Te hemos enviado un correo a <strong>{email}</strong> con las instrucciones para restablecer tu contraseña.
                            </p>
                            <br />
                            <p style={{color: '#555', fontSize: '13px', width: '90%', margin: 'auto'}}>
                                (Si no lo ves, revisa tu carpeta de spam)
                            </p>
                            <br />
                            <Link to="/login" style={{marginTop: '15px'}}>Volver a Iniciar Sesión</Link>
                        </div>
                    )}

                </div>
            </div>
        </>
    );
}

export default RecuperarContrasena;
