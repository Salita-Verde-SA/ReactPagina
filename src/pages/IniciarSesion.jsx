import React, { useState, useContext } from 'react'; 
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { rutaRedireccionSegura } from '../utils/redireccion';
import { useAuth } from '../context/AuthContext';
import '../css/Login-and-Register/IniciarSesion.css';
import { ModalContext } from '../context/ModalContext'; 

function IniciarSesion() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false); 
    const [cargando, setCargando] = useState(false);
    
    const { login } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { showModal } = useContext(ModalContext); 

    const handleSubmit = async (event) => {
        event.preventDefault();
        setCargando(true);

        try {
            const resultado = await login(username, password);

            if (resultado.exito) {
                navigate(rutaRedireccionSegura(searchParams.get('redirect')), { replace: true });
            } else {
                if (resultado.mensaje === "CUENTA_DESHABILITADA") {
                    showModal(
                        "Cuenta Deshabilitada",
                        "Tu cuenta ha sido deshabilitada. Para reactivarla, por favor contacta a rumbleempresa@gmail.com",
                        "warning"
                    );
                } else {
                    showModal("Error de Inicio de Sesión", resultado.mensaje, "error");
                }
            }
        } catch (error) {
            showModal("Error", "Error al iniciar sesión", "error");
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
                    <form className="formulario" onSubmit={handleSubmit}>
                        
                        {/* --- CAMBIO AQUÍ: H1 REEMPLAZADO --- */}
                        <div className="form-title">
                          <h2>Iniciar Sesión</h2>
                          <p><span>¡Hola de nuevo!</span> Te estábamos esperando.</p>
                        </div>
                        {/* --- FIN CAMBIO --- */}
                        
                        <div className="input-wrapper">
                            <i className="bi bi-person input-icon"></i>
                            <input
                                className="input input-email"
                                type="text"
                                placeholder="Usuario"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </div>

                        <div className="input-wrapper">
                             <i className="bi bi-lock input-icon"></i>
                            <input
                                className="input input-contraseña"
                                type={showPassword ? "text" : "password"} 
                                placeholder="Contraseña"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <i 
                                className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'} password-toggle-icon`}
                                onClick={() => setShowPassword(!showPassword)} 
                            ></i>
                        </div>

                        <Link to="/recuperar-contrasena">Olvidé mi contraseña</Link>
                        <button type="submit" disabled={cargando}>
                            {cargando ? 'Iniciando...' : 'Iniciar sesión'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}

export default IniciarSesion;