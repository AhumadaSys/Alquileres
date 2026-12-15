import { api } from "./client.js";

export const listarPropiedades = () => api("/propiedades");

export const crearPropiedad = (datos) =>
  api("/propiedades", { method: "POST", body: datos });

export const modificarPropiedad = (id, datos) =>
  api(`/propiedades/${id}`, { method: "PATCH", body: datos });

export const eliminarPropiedad = (id) =>
  api(`/propiedades/${id}`, { method: "DELETE" });