import { api } from "./client.js";

export const listarInquilinos = (q = "") =>
  api(`/inquilinos${q ? `?q=${encodeURIComponent(q)}` : ""}`);

export const crearInquilino = (datos) =>
  api("/inquilinos", { method: "POST", body: datos });

export const modificarInquilino = (id, datos) =>
  api(`/inquilinos/${id}`, { method: "PATCH", body: datos });

export const eliminarInquilino = (id) =>
  api(`/inquilinos/${id}`, { method: "DELETE" });