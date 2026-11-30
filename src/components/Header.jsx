import { useToast } from './feedback/Toast';
import { TEXTOS } from '../utils/textos';
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLocalidad } from "../hooks/useLocalidad";
import { useEsMovil } from "../hooks/useEsMovil";
import { useCierreConAtras } from "../hooks/useCierreConAtras";
import { useFotoPerfil } from "../hooks/useFotoPerfil";
import { useCantidadCarrito } from "../hooks/useCantidadCarrito";
import { useDesplazado } from "../hooks/useDesplazado";
import { useOcultarAlScroll } from "../hooks/useOcultarAlScroll";
import { usePrefiereMenosMovimiento } from "../hooks/usePrefiereMenosMovimiento";
import BuscadorUniversal from "./ui/BuscadorUniversal";
import Icono from "./ui/Icono";
import BuscadorConHaz from "./ui/BuscadorConHaz";
import HeaderAcciones from "./shell/HeaderAcciones";
import BarraInferior from "./shell/BarraInferior";
import MenuMovil from "./shell/MenuMovil";
import SelectorLocalidad from "./shell/SelectorLocalidad";
import "../css/shell/header.css";

/**
 * Header de la app: marca solo-texto (que es el enlace al inicio), buscador + localidad (>= 768 px) y acciones.
 * En < 768 px: grilla buscar | marca centrada | acciones; buscar desplegable y menú móvil que abre el avatar.
 */
function Header({ isDarkMode, toggleTheme }) {
  const { usuario, autenticado, logout } = useAuth();
  const { avisar } = useToast();
  const { localidadSeleccionada, localidades, cambiarLocalidad, cargando: cargandoLocalidad } = useLocalidad();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const movil = useEsMovil();
  const desplazado = useDesplazado();
  const bajando = useOcultarAlScroll();
  const reducido = usePrefiereMenosMovimiento();
  const foto = useFotoPerfil(usuario);
  const cantidadCarrito = useCantidadCarrito();

  const [menuUsuario, setMenuUsuario] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);
  const [buscarAbierto, setBuscarAbierto] = useState(false);

  // El campo del header refleja la consulta de /buscar (design D12).
  const enBusqueda = pathname === "/buscar";
  const enPerfilPropio = pathname === "/perfil";
  const consulta = enBusqueda ? params.get("q") ?? "" : null;
  const [texto, setTexto] = useState(consulta ?? "");
  useEffect(() => {
    if (consulta !== null) setTexto(consulta);
  }, [consulta]);

  const botonUsuarioRef = useRef(null);
  const menuUsuarioRef = useRef(null);
  const campoMovilRef = useRef(null);
  const lupaRef = useRef(null);
  const focoALupa = useRef(false);
  // Abrir con el dedo no enfoca el campo (no salta el teclado); con teclado (click con detail 0) sí.
  const focoAlAbrir = useRef(false);
  const cabeceraRef = useRef(null);

  const abierto = menuUsuario || menuMovil || buscarAbierto;
  const buscando = movil && buscarAbierto && !enBusqueda;
  // Móvil: el header se esconde al bajar y vuelve al subir; nunca con un menú o el buscador abiertos.
  const oculto = movil && bajando && !menuMovil && !buscarAbierto;

  const cerrarBuscador = useCallback((devolverFoco = true) => {
    setBuscarAbierto(false);
    // El foco se devuelve tras el render: mientras está expandido la lupa está oculta (visibility) y no puede recibirlo.
    focoALupa.current = devolverFoco;
  }, []);

  // "Atrás" del navegador/celular cierra el buscador móvil en vez de abandonar la página.
  const marcadorActivo = useCierreConAtras(buscando, () => setBuscarAbierto(false));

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
      if (e.key !== "Escape") return;
      // Con el buscador móvil expandido (y sin menú), Escape lo colapsa y el foco vuelve a la lupa.
      if (buscarAbierto && !menuMovil && !menuUsuario) cerrarBuscador();
      else cerrarTodo(true);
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
  }, [abierto, menuUsuario, menuMovil, buscarAbierto, cerrarTodo, cerrarBuscador]);

  // Cambiar de ruta cierra el buscador desplegable.
  useEffect(() => {
    setBuscarAbierto(false);
  }, [pathname]);

  useEffect(() => {
    if (buscarAbierto) {
      if (focoAlAbrir.current) campoMovilRef.current?.focus();
      focoAlAbrir.current = false;
    }
    else if (focoALupa.current) {
      focoALupa.current = false;
      lupaRef.current?.focus();
    }
  }, [buscarAbierto]);

  // Actualizar localidad cuando cambie el usuario autenticado
  useEffect(() => {
    if (usuario && usuario.localidad && !cargandoLocalidad && usuario.localidad !== localidadSeleccionada) {
      cambiarLocalidad(usuario.localidad);
    }
  }, [usuario, cargandoLocalidad]); // eslint-disable-line react-hooks/exhaustive-deps

  const buscar = (q) => {
    navigate(`/buscar?${new URLSearchParams({ q, tipo: "todo" }).toString()}`, { replace: marcadorActivo() });
    setBuscarAbierto(false);
  };

  const cerrarSesion = async () => {
    cerrarTodo();
    await logout();
    avisar({ tipo: 'exito', texto: TEXTOS.sesionCerrada });
    navigate("/login");
  };

  // Buscar (barra inferior): abre/cierra el campo del header; en /buscar manda el campo de la página, que se enfoca.
  const alternarBuscar = (evento) => {
    const porTeclado = evento?.detail === 0;
    if (enBusqueda) {
      const campo = [...document.querySelectorAll('input[type="search"]')].find((i) => !i.closest("header"));
      if (porTeclado) campo?.focus();
      else campo?.scrollIntoView?.({ block: "center", behavior: "smooth" });
      return;
    }
    if (buscarAbierto) cerrarBuscador(false);
    else {
      focoAlAbrir.current = porTeclado;
      setBuscarAbierto(true);
      setMenuMovil(false);
    }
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
    onChange: (id) => cambiarLocalidad(id),
  };

  return (
    <>
      <header
        ref={cabeceraRef}
        className={`ui-header${desplazado ? "" : " ui-header--arriba"}${oculto ? " ui-header--oculto" : ""}${buscando ? " ui-header--buscando" : ""}${reducido ? " ui-header--sin-movimiento" : ""}`}
      >
        {movil && (
          <div className="ui-header__izq">
            {/* Con sesión la lupa vive en la barra inferior; sin sesión (no hay barra) queda aquí */}
            {/* En el perfil propio, la hamburguesa abre el menú de cuenta (el avatar de la barra lleva al perfil) */}
            {autenticado && enPerfilPropio && (
              <button
                type="button"
                ref={botonUsuarioRef}
                className="ui-circular ui-circular--sm ui-circular--plano"
                aria-label="Menú de tu cuenta"
                aria-haspopup="dialog"
                aria-expanded={menuMovil}
                onClick={alternarMenu}
              >
                <Icono nombre="menu" />
              </button>
            )}
            {!autenticado && !enBusqueda && (
              <button
                type="button"
                ref={lupaRef}
                className="ui-circular ui-circular--sm ui-circular--plano"
                aria-label="Buscar"
                aria-expanded={buscando}
                onClick={alternarBuscar}
              >
                <Icono nombre="buscar" />
              </button>
            )}
          </div>
        )}

        <Link to="/" className="ui-header__marca" aria-label="Rumble, inicio" onClick={() => cerrarTodo()}>
          {!movil && <img src="/img/paletaenverde.png" alt="" width="30" height="30" />}
          <span>Rumble</span>
        </Link>

        {!movil && (
          <div className="ui-header__centro">
            <BuscadorConHaz universal valor={texto} onCambio={setTexto} onEnviar={buscar} etiqueta="Buscar personas, lugares o eventos" />
            <SelectorLocalidad {...localidad} />
          </div>
        )}

        <HeaderAcciones
          movil={movil}
          usuario={autenticado ? usuario : null}
          foto={foto}
          cantidadCarrito={cantidadCarrito}
          menuAbierto={movil ? menuMovil : menuUsuario}
          onAlternarMenu={alternarMenu}
          botonUsuarioRef={botonUsuarioRef}
          menuUsuarioRef={menuUsuarioRef}
          isDarkMode={isDarkMode}
          toggleTheme={toggleTheme}
          onCerrar={() => cerrarTodo()}
          onLogout={cerrarSesion}
        />

        {movil && !enBusqueda && (
          <div className="ui-header__buscador-movil" aria-hidden={!buscando} inert={!buscando}>
            <BuscadorUniversal
              inputRef={campoMovilRef}
              valor={texto}
              onCambio={setTexto}
              onEnviar={buscar}
              onSeleccion={() => setBuscarAbierto(false)}
              reemplazar={marcadorActivo}
              variante="linea"
              limpiable
              anclaPanelRef={cabeceraRef}
              etiqueta="Buscar personas, lugares o eventos"
              placeholder="Personas, lugares o eventos"
            />
            <button type="button" className="ui-header__cancelar" onClick={() => cerrarBuscador()}>
              Cancelar
            </button>
          </div>
        )}
      </header>

      {movil && autenticado && usuario && (
        <BarraInferior
          foto={foto}
          cantidadCarrito={cantidadCarrito}
          onCerrar={() => cerrarTodo()}
          buscando={buscando}
          onBuscar={alternarBuscar}
          buscarRef={lupaRef}
        />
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
