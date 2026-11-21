import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLocalidad } from "../context/LocalidadContext";
import { useEsMovil } from "../hooks/useEsMovil";
import { useFotoPerfil } from "../hooks/useFotoPerfil";
import { useCantidadCarrito } from "../hooks/useCantidadCarrito";
import Buscador from "./ui/Buscador";
import BotonCircular from "./ui/BotonCircular";
import HeaderAcciones from "./shell/HeaderAcciones";
import MenuMovil from "./shell/MenuMovil";
import SelectorLocalidad from "./shell/SelectorLocalidad";
import "../css/shell/header.css";

/**
 * Header de la app: marca, inicio + buscador + localidad (>= 768 px) y acciones.
 * En < 768 px: buscar desplegable y menú móvil que abre el avatar.
 */
function Header({ isDarkMode, toggleTheme }) {
  const { usuario, autenticado, logout } = useAuth();
  const { localidadSeleccionada, localidades, cambiarLocalidad, cargando: cargandoLocalidad } = useLocalidad();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const movil = useEsMovil();
  const foto = useFotoPerfil(usuario);
  const cantidadCarrito = useCantidadCarrito();

  const [menuUsuario, setMenuUsuario] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);
  const [buscarAbierto, setBuscarAbierto] = useState(false);
  const [conScroll, setConScroll] = useState(false);

  // El campo del header refleja la consulta de /buscar (design D12).
  const enBusqueda = pathname === "/buscar";
  const consulta = enBusqueda ? params.get("q") ?? "" : null;
  const [texto, setTexto] = useState(consulta ?? "");
  useEffect(() => {
    if (consulta !== null) setTexto(consulta);
  }, [consulta]);

  const botonUsuarioRef = useRef(null);
  const menuUsuarioRef = useRef(null);
  const campoMovilRef = useRef(null);

  const abierto = menuUsuario || menuMovil;

  const cerrarTodo = useCallback((devolverFoco = false) => {
    setMenuUsuario(false);
    setMenuMovil(false);
    setBuscarAbierto(false);
    if (devolverFoco) botonUsuarioRef.current?.focus();
  }, []);

  // El menú móvil bloquea el scroll del body mientras está abierto y lo restaura siempre.
  useEffect(() => {
    document.body.style.overflow = menuMovil ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuMovil]);

  // Pasar a >= 768 px cierra el menú móvil.
  useEffect(() => {
    if (!movil) setMenuMovil(false);
    else setMenuUsuario(false);
  }, [movil]);

  // Escape y clic fuera cierran los desplegables.
  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (e) => {
      if (e.key === "Escape") cerrarTodo(true);
    };
    const alPulsar = (e) => {
      if (!menuUsuario) return;
      const dentro = menuUsuarioRef.current?.contains(e.target) || botonUsuarioRef.current?.contains(e.target);
      if (!dentro) setMenuUsuario(false);
    };
    document.addEventListener("keydown", alTeclear);
    document.addEventListener("mousedown", alPulsar);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("mousedown", alPulsar);
    };
  }, [abierto, menuUsuario, cerrarTodo]);

  // Cambiar de ruta cierra el buscador desplegable.
  useEffect(() => {
    setBuscarAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (buscarAbierto) campoMovilRef.current?.focus();
  }, [buscarAbierto]);

  // Vidrio solo cuando hay scroll.
  useEffect(() => {
    const alScroll = () => setConScroll(window.scrollY > 4);
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  // Actualizar localidad cuando cambie el usuario autenticado
  useEffect(() => {
    if (usuario && usuario.localidad && !cargandoLocalidad && usuario.localidad !== localidadSeleccionada) {
      cambiarLocalidad(usuario.localidad);
    }
  }, [usuario, cargandoLocalidad]); // eslint-disable-line react-hooks/exhaustive-deps

  const buscar = (q) => {
    navigate(`/buscar?${new URLSearchParams({ q }).toString()}`);
    setBuscarAbierto(false);
  };

  const cerrarSesion = async () => {
    cerrarTodo();
    await logout();
    navigate("/login");
  };

  const alternarMenu = () => {
    if (movil) {
      setMenuMovil((v) => !v);
      setBuscarAbierto(false);
    } else {
      setMenuUsuario((v) => !v);
    }
  };

  const localidad = {
    value: localidadSeleccionada,
    localidades,
    onChange: (e) => cambiarLocalidad(e.target.value),
  };

  return (
    <>
      <header className={`ui-header${conScroll ? " ui-header--scroll ui-vidrio" : ""}`}>
        <Link to="/" className="ui-header__marca" onClick={() => cerrarTodo()}>
          <img src="/img/paletaenverde.png" alt="" width="30" height="30" />
          <span>Rumble</span>
        </Link>

        {!movil && (
          <div className="ui-header__centro">
            <BotonCircular etiqueta="Inicio" icono="inicio" onClick={() => navigate("/")} />
            <Buscador valor={texto} onCambio={setTexto} onEnviar={buscar} etiqueta="Buscar eventos o lugares" />
            <SelectorLocalidad {...localidad} />
          </div>
        )}

        <HeaderAcciones
          movil={movil}
          usuario={autenticado ? usuario : null}
          foto={foto}
          cantidadCarrito={cantidadCarrito}
          mostrarBuscar={!enBusqueda}
          buscarAbierto={buscarAbierto}
          onAlternarBuscar={() => {
            setBuscarAbierto((v) => !v);
            setMenuMovil(false);
          }}
          menuAbierto={movil ? menuMovil : menuUsuario}
          onAlternarMenu={alternarMenu}
          botonUsuarioRef={botonUsuarioRef}
          menuUsuarioRef={menuUsuarioRef}
          isDarkMode={isDarkMode}
          toggleTheme={toggleTheme}
          onCerrar={() => cerrarTodo()}
          onLogout={cerrarSesion}
        />
      </header>

      {movil && buscarAbierto && !enBusqueda && (
        <div className="ui-header__buscar ui-vidrio">
          <Buscador inputRef={campoMovilRef} onEnviar={buscar} etiqueta="Buscar eventos o lugares" />
        </div>
      )}

      {movil && menuMovil && autenticado && usuario && (
        <MenuMovil
          usuario={usuario}
          isDarkMode={isDarkMode}
          toggleTheme={toggleTheme}
          localidad={localidad}
          onCerrar={() => cerrarTodo(true)}
          onLogout={cerrarSesion}
        />
      )}
    </>
  );
}

export default Header;
