import { useState } from "react";
import { useAuth } from "../context/useAuth.js";
import { cambiarCredenciales } from "../api/auth.js";
import MensajeError from "../components/MensajeError.jsx";

export default function Configuracion() {
  const { usuario, actualizarUsuario } = useAuth();
  const [usuarioNuevo, setUsuarioNuevo] = useState(usuario);
  const [passwordNueva, setPasswordNueva] = useState("");
  const [repetir, setRepetir] = useState("");
  const [passwordActual, setPasswordActual] = useState("");
  const [error, setError] = useState(null);
  const [exito, setExito] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setExito("");

    // Solo se envía lo que cambió
    const cambios = {};
    const nombre = usuarioNuevo.trim();
    if (nombre !== usuario) cambios.usuario_nuevo = nombre;
    if (passwordNueva) {
      if (passwordNueva !== repetir) {
        setError(new Error("Las contraseñas nuevas no coinciden"));
        return;
      }
      cambios.password_nueva = passwordNueva;
    }
    if (Object.keys(cambios).length === 0) {
      setError(new Error("No hay cambios para guardar"));
      return;
    }

    setEnviando(true);
    try {
      const r = await cambiarCredenciales({ password_actual: passwordActual, ...cambios });
      actualizarUsuario(r.usuario);
      setUsuarioNuevo(r.usuario);
      setPasswordActual("");
      setPasswordNueva("");
      setRepetir("");
      setExito("Datos actualizados. Las demás sesiones abiertas se cerraron.");
    } catch (err) {
      setError(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section>
      <div className="pagina__cabecera">
        <h1>Configuración</h1>
      </div>

      <form className="tarjeta formulario configuracion" onSubmit={enviar}>
        <h2 className="configuracion__titulo">Acceso a la aplicación</h2>

        <label className="campo">
          Usuario
          <input
            type="text"
            value={usuarioNuevo}
            onChange={(e) => setUsuarioNuevo(e.target.value)}
            autoComplete="username"
            minLength={3}
            maxLength={50}
            required
          />
        </label>

        <label className="campo">
          Nueva contraseña
          <input
            type="password"
            value={passwordNueva}
            onChange={(e) => setPasswordNueva(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            placeholder="Dejalo vacío para no cambiarla"
          />
        </label>

        <label className="campo">
          Repetir nueva contraseña
          <input
            type="password"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            autoComplete="new-password"
            disabled={!passwordNueva}
            required={Boolean(passwordNueva)}
          />
        </label>

        <label className="campo">
          Contraseña actual
          <input
            type="password"
            value={passwordActual}
            onChange={(e) => setPasswordActual(e.target.value)}
            autoComplete="current-password"
            required
          />
          <span className="ayuda">Es necesaria para confirmar cualquier cambio.</span>
        </label>

        {exito && <p className="disp disp--ok">{exito}</p>}
        <MensajeError error={error} />

        <div className="acciones acciones--derecha">
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </form>
    </section>
  );
}