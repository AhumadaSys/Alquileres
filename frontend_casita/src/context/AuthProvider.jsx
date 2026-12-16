import { useEffect, useState } from "react";
import { AuthContext } from "./AuthContext.js";
import { api } from "../api/client.js";

export default function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app, consulta si ya hay una sesión activa (cookie)
  useEffect(() => {
    api("/auth/me")
      .then((datos) => setUsuario(datos.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setCargando(false));
  }, []);

  async function login(nombre, password) {
    await api("/auth/login", { method: "POST", body: { usuario: nombre, password } });
    setUsuario(nombre);
  }

  async function logout() {
    await api("/auth/logout", { method: "POST" });
    setUsuario(null);
  }

  function actualizarUsuario(nombre) {
    setUsuario(nombre);
  }

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, logout, actualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  );
}