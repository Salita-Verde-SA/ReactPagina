import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/Login-and-Register/IniciarSesion.css';

function IniciarSesion() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setCargando(true);

        const resultado = await login(username, password);
        
        if (resultado.exito) {
            navigate('/');
        } else {
            setError(resultado.mensaje);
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
                        <h1>Iniciar sesión</h1>
                        
                        {error && <div style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
                        
                        <input
                            className="input input-email"
                            type="text"
                            placeholder="Usuario"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                        <input
                            className="input input-contraseña"
                            type="password"
                            placeholder="Contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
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