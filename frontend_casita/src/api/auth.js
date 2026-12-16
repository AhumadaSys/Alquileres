import { api } from "./client.js";

export const cambiarCredenciales = (datos) =>
  api("/auth/credenciales", { method: "PATCH", body: datos });