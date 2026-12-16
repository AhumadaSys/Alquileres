import { api } from "./client.js";

export const obtenerEstadisticas = (anio) => api(`/estadisticas?anio=${anio}`);