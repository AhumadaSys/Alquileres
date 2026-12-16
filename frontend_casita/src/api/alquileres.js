import { api } from "./client.js";

export const listarAlquileres = ({ propiedad_id, desde, hasta }) => {
  const params = new URLSearchParams();
  if (propiedad_id) params.set("propiedad_id", propiedad_id);
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);
  return api(`/alquileres?${params}`);
};

export const crearAlquiler = (datos) => api("/alquileres", { method: "POST", body: datos });

export const modificarAlquiler = (id, datos) =>
  api(`/alquileres/${id}`, { method: "PATCH", body: datos });

export const eliminarAlquiler = (id) => api(`/alquileres/${id}`, { method: "DELETE" });

export const disponibilidad = ({ propiedad_id, fecha_ingreso, fecha_egreso, excluir_id }) => {
  const params = new URLSearchParams({ propiedad_id, fecha_ingreso, fecha_egreso });
  if (excluir_id) params.set("excluir_id", excluir_id);
  return api(`/alquileres/disponibilidad?${params}`);
};