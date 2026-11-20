import React, { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
// ¡Importante! Reutilizamos el mismo CSS de IniciarSesion
import '../css/Login-and-Register/IniciarSesion.css'; 

function RecuperarContrasena() {
    const [email, setEmail] = useState('');
    const [cargando, setCargando] = useState(false);
    const [pasoEnviado, setPasoEnviado] = useState(false); 
    const { showModal } = useContext(ModalContext);

    const handleSubmit = async (event) => {
        event.preventDefault();
        
        if (!email) {
             showModal('Error', 'Por favor, ingresa un correo electrónico.', 'warning');
             return;
        }

        setCargando(true);

        await new Promise(resolve => setTimeout(resolve, 1500));
        
        if (email.toLowerCase() === "error@rumble.com") {
            showModal('Correo no encontrado', 'No se encontró una cuenta asociada a ese correo electrónico.', 'error');
        } else {
            setPasoEnviado(true); 
        }

        setCargando(false);
    };

    return (
        <>
            <div className="fondo">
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

                <div className="inicio">
                    <img
                        className="logo-inicio"
                        src="/img/paletaenverde.png"
                        alt="Logo paleta"
                    />
                    
                    { !pasoEnviado ? (
                        // --- PASO 1: Formulario para ingresar correo ---
                        <form className="formulario" onSubmit={handleSubmit}>
                            
                            {/* --- CAMBIO AQUÍ --- */}
                            <div className="form-title">
                              <h2>Recuperar Contraseña</h2>
                              <p><span>Ingresa tu correo</span> y te enviaremos un enlace.</p>
                            </div>
                            
                            {/* --- CAMBIO AQUÍ --- */}
                            <div className="input-wrapper">
                                <i className="bi bi-envelope input-icon"></i>
                                <input
                                    className="input input-email"
                                    type="email"
                                    placeholder="Correo electrónico"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <button type="submit" disabled={cargando}>
                                {cargando ? 'Enviando...' : 'Enviar enlace'}
                            </button>
                            
                            <Link to="/login" style={{marginTop: '15px', textAlign: 'center', width: '90%'}}>Volver a Iniciar Sesión</Link>
                        </form>
                    ) : (
                        // --- PASO 2: Mensaje de éxito ---
                        <div className="formulario" style={{paddingBottom: '30px'}}>
                            
                            {/* --- CAMBIO AQUÍ --- */}
                            <div className="form-title">
                              <h2>Correo Enviado</h2>
                              <p><span>¡Revisa tu bandeja de entrada!</span> (y spam).</p>
                            </div>

                            <p style={{color: '#333', fontSize: '15px', lineHeight: '1.5', width: '90%', margin: '0 auto 20px auto', textAlign: 'left'}}>
                                Te hemos enviado un correo a <strong>{email}</strong> con las instrucciones para restablecer tu contraseña.
                            </p>

                            <Link to="/login" style={{marginTop: '15px', textAlign: 'center', width: '90%'}}>Volver a Iniciar Sesión</Link>
                        </div>
                    )}

                </div>
            </div>
        </>
    );
}

export default RecuperarContrasena;