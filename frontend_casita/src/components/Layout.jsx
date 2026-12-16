import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";

export default function Layout() {
  const { usuario, logout } = useAuth();

  return (
    <div className="layout">
      <header className="layout__cabecera">
        <span className="layout__marca">Gestión de alquileres</span>

        <nav className="layout__nav">
          <NavLink to="/calendario">Calendario</NavLink>
          <NavLink to="/propiedades">Propiedades</NavLink>
          <NavLink to="/inquilinos">Inquilinos</NavLink>
          <NavLink to="/estadisticas">Estadísticas</NavLink>
          <NavLink to="/configuracion">Configuración</NavLink>
        </nav>

        <div className="layout__usuario">
          <span>{usuario}</span>
          <button className="boton boton--secundario" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <main className="layout__contenido">
        <Outlet />
      </main>
    </div>
  );
}