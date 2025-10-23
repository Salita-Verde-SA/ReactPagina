import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/Login-and-Register/IniciarSesion.css';

// Ya no necesitamos useContext ni ThemeContext porque quitamos el interruptor visual
// import { useContext } from 'react';
// import { ThemeContext } from '../App'; // Asumiendo que crearás este contexto

function IniciarSesion() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Ya no necesitamos obtener isDarkMode
    // const themeContext = useContext(ThemeContext);
    // const isDarkMode = themeContext ? themeContext.isDarkMode : true;


    const handleSubmit = (event) => {
        event.preventDefault();
        console.log('Iniciando sesión con:', { email, password });
    };

    return (
        <>
            <div className="fondo">

                <header className="login-header" id="headernone">
                    
                    {/* --- BLOQUE DEL INTERRUPTOR ELIMINADO --- */}
                    {/* <div className="tema-claro-oscuro-header">
                        <i className='bx bx-moon'></i>
                        <label className="interruptor" id="toggle">
                            <input
                                type="checkbox"
                                checked={!isDarkMode}
                                readOnly
                            />
                            <span className="deslizador"></span>
                        </label>
                        <i className='bx bx-sun'></i>
                    </div> */}
                    {/* --- FIN DEL BLOQUE ELIMINADO --- */}

                    {/* Dejamos solo el logo y los botones */}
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
                        {/* <img id="logo-rumble-login"
                            src="/img/RUMBLESINICONO.png"
                        /> */}
                        <input
                            className="input input-email"
                            type="email"
                            placeholder="Correo electrónico"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <input
                            className="input input-contraseña"
                            type="password"
                            placeholder="Contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Link to="/recuperar-cuenta">Olvidé mi contraseña</Link>
                        <button type="submit">Iniciar sesión</button>
                    </form>
                </div>
            </div>
        </>
    );
}

// Ya no necesitamos exportar ThemeContext si no lo usamos
// const ThemeContext = React.createContext(null);

export default IniciarSesion;
// export { ThemeContext };