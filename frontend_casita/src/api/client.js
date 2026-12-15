export class ApiError extends Error {
  constructor(status, mensaje, datos) {
    super(mensaje);
    this.status = status;
    this.datos = datos; // cuerpo completo de la respuesta (detalles, conflictos, etc.)
  }
}

export async function api(ruta, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`/api${ruta}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "No se pudo conectar con el servidor");
  }

  if (res.status === 204) return null;

  const datos = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, datos?.error ?? "Error del servidor", datos);
  }
  return datos;
}