import React, { useState, useContext } from 'react'; 
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ModalContext } from '../context/ModalContext'; 


// --- 2. Importamos el MISMO CSS de IniciarSesion ---
import '../css/paginas/auth.css'; 

function IniciarSesionAdmin() {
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

        try {
            const resultado = await login(username, password);

            if (resultado.exito) {
                // --- 3. Redirigimos a VistaAdminBoliche ---
                navigate("/vista-admin-boliche"); 
            } else {
                // Mensaje de error más apropiado
                showModal("Acceso Denegado", resultado.mensaje || "Usuario o contraseña incorrectos", "error");
            }
        } catch (error) {
            showModal("Error", "Error al intentar iniciar sesión", "error");
        }

        setCargando(false);
    };

    return (
        <>
            <div className="fondo">

                {/* --- 4. Usamos el mismo layout de 2 columnas --- */}
                <div className="login-wrapper-flex">

                    <div className="inicio">
                        <img
                            className="logo-inicio"
                            src="/img/paletaenverde.png"
                            alt="Logo paleta"
                        />
                        <form className="formulario" onSubmit={handleSubmit}>
                            
                            {/* --- 5. Textos personalizados para Admin --- */}
                            <div className="form-title">
                              <h2>Acceso Administrador</h2>
                              <p><span>Panel de</span> gestión de eventos.</p>
                            </div>
                            
                            <div className="input-wrapper">
                                {/* Icono diferente para admin */}
                                <i className="bi bi-person-workspace input-icon"></i> 
                                <input
                                    className="input input-email"
                                    type="text"
                                    placeholder="Usuario Admin"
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

                            {/* Quitamos el link de "olvidé contraseña" para admin */}
                            
                            <button type="submit" disabled={cargando} style={{marginTop: '25px'}}>
                                {cargando ? 'Accediendo...' : 'Acceder'}
                            </button>
                        </form>
                    </div>
                </div> 

            </div>
        </>
    );
}

export default IniciarSesionAdmin;