import React, { useState, useContext } from 'react'; 
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/Login-and-Register/IniciarSesion.css'; 
import { ModalContext } from '../context/ModalContext'; 

function IniciarSesionGerente() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false); 
    const [cargando, setCargando] = useState(false);
    
    const { login } = useAuth(); 
    const navigate = useNavigate();
    const { showModal } = useContext(ModalContext); 

    const handleSubmit = async (event) => {
        event.preventDefault();
        setCargando(true);

        const resultado = await login(username, password);
        
        if (resultado.exito) {
            navigate('/vista-administrador'); 
        } else {
            showModal("Acceso Denegado", resultado.mensaje || "Usuario o contraseña incorrectos", "error"); 
        }
        
        setCargando(false);
    };

    return (
        <>
            <div className="fondo">

                {/* --- HEADER MODIFICADO (VACÍO) --- */}
                <header className="login-header" id="headernone">
                    {/* Contenido del header eliminado según solicitud */}
                </header>
                {/* --- FIN DE LA MODIFICACIÓN --- */}

                <div className="inicio">
                    <img
                        className="logo-inicio"
                        src="/img/paletaenverde.png"
                        alt="Logo paleta"
                    />
                    <form className="formulario" onSubmit={handleSubmit}>
                        
                        <div className="form-title">
                          <h2>Acceso Gerencial</h2>
                          <p><span>Panel de</span> Administración General.</p>
                        </div>
                        
                        <div className="input-wrapper">
                            <i className="bi bi-person-gear input-icon"></i>
                            <input
                                className="input input-email"
                                type="text"
                                placeholder="Usuario Gerente"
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

                        <button type="submit" disabled={cargando}>
                            {cargando ? 'Accediendo...' : 'Acceder'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}

export default IniciarSesionGerente;