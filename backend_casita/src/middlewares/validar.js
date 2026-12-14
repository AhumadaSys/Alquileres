export const CALIFICACIONES = ["Mala", "Buena", "Excelente", "Revisión"];

const texto = (v) => (typeof v === "string" ? v.trim() : "");
const sinAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const calificacionPorClave = new Map(CALIFICACIONES.map((c) => [sinAcentos(c), c]));

// Reglas reutilizables. Cada validar devuelve { valor } o { error }
const textoObligatorio = (campo, max = 200) => ({
  obligatorio: true,
  validar: (v) => {
    const t = texto(v);
    if (!t) return { error: `${campo} no puede estar vacío` };
    if (t.length > max) return { error: `${campo} no puede superar los ${max} caracteres` };
    return { valor: t };
  },
});

const enteroObligatorio = (campo, min, max) => ({
  obligatorio: true,
  validar: (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= min && n <= max
      ? { valor: n }
      : { error: `${campo} debe ser un entero entre ${min} y ${max}` };
  },
});

const REGLAS_INQUILINO = {
  nombre: textoObligatorio("nombre"),
  apellido: textoObligatorio("apellido"),
  nota: {
    // Opcional. null o "" la borran
    validar: (v) => {
      if (v === null || v === "") return { valor: null };
      if (typeof v !== "string") return { error: "nota debe ser texto" };
      const n = v.trim();
      if (n.length > 1000) return { error: "nota no puede superar los 1000 caracteres" };
      return { valor: n || null };
    },
  },
  calificacion: {
    defecto: "Buena",
    validar: (v) => {
      const c = typeof v === "string" ? calificacionPorClave.get(sinAcentos(v.trim())) : undefined;
      return c ? { valor: c } : { error: `calificacion debe ser una de: ${CALIFICACIONES.join(", ")}` };
    },
  },
  cantidad_personas: enteroObligatorio("cantidad_personas", 1, 100),
  telefonos: {
    obligatorio: true,
    validar: (v) => {
      if (!Array.isArray(v) || v.length === 0) {
        return { error: "telefonos debe ser un array con al menos un número" };
      }
      if (v.length > 5) return { error: "telefonos no puede tener más de 5 números" };
      const lista = [...new Set(v.map(texto))];
      if (lista.some((t) => !/^\+?[\d\s-]{6,20}$/.test(t))) {
        return { error: "cada teléfono debe tener entre 6 y 20 caracteres (dígitos, espacios, guiones, + inicial)" };
      }
      return { valor: lista };
    },
  },
};

const REGLAS_PROPIEDAD = {
  nombre: textoObligatorio("nombre", 100),
  capacidad: enteroObligatorio("capacidad", 1, 100),
  descripcion: textoObligatorio("descripcion", 2000),
};

function procesar(reglas, body, parcial) {
  const errores = [];
  const datos = {};

  for (const [campo, regla] of Object.entries(reglas)) {
    const v = body[campo];

    if (v === undefined) {
      if (parcial) continue; // PATCH: solo se tocan los campos enviados
      if (regla.obligatorio) {
        errores.push(`${campo} es obligatorio`);
      } else {
        datos[campo] = regla.defecto ?? null; // calificacion → "Buena", nota → null
      }
      continue;
    }

    const r = regla.validar(v);
    if (r.error) errores.push(r.error);
    else datos[campo] = r.valor;
  }

  if (parcial && !errores.length && Object.keys(datos).length === 0) {
    errores.push("No se envió ningún campo para modificar");
  }

  return { errores, datos };
}

function middleware(reglas, parcial) {
  return (req, res, next) => {
    const { errores, datos } = procesar(reglas, req.body ?? {}, parcial);
    if (errores.length) {
      return res.status(400).json({ error: "Datos inválidos", detalles: errores });
    }
    req.datos = datos;
    next();
  };
}

export function validarId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID inválido" });
  }
  req.id = id;
  next();
}
// ---- Alquileres ----
const HORA_INGRESO = "12:00";
const HORA_EGRESO = "10:00";

const fechaHora = (campo, horaPorDefecto) => ({
  obligatorio: true,
  validar: (v) => {
    const formato = `${campo} debe tener formato YYYY-MM-DD o YYYY-MM-DDTHH:MM`;
    if (typeof v !== "string") return { error: formato };
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(v.trim());
    if (!m) return { error: formato };

    const [, y, mo, d, h, mi] = m;
    const [hh, mm] = h === undefined ? horaPorDefecto.split(":") : [h, mi];
    const fecha = new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mm));
    const valida =
      fecha.getUTCFullYear() === +y &&
      fecha.getUTCMonth() === +mo - 1 &&
      fecha.getUTCDate() === +d &&
      fecha.getUTCHours() === +hh &&
      fecha.getUTCMinutes() === +mm;

    return valida
      ? { valor: `${y}-${mo}-${d}T${hh}:${mm}` }
      : { error: `${campo} no es una fecha u hora válida` };
  },
});

const monto = (campo, { obligatorio = false, defecto } = {}) => ({
  obligatorio,
  defecto,
  validar: (v) => {
    const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1e9) {
      return { error: `${campo} debe ser un número entre 0 y 1000000000` };
    }
    return { valor: Math.round(n * 100) / 100 };
  },
});

export const REGLAS_ALQUILER = {
  propiedad_id: enteroObligatorio("propiedad_id", 1, 1_000_000_000),
  inquilino_id: enteroObligatorio("inquilino_id", 1, 1_000_000_000),
  cantidad_personas: enteroObligatorio("cantidad_personas", 1, 100),
  descripcion: {
    // Opcional. null o "" la borran
    validar: (v) => {
      if (v === null || v === "") return { valor: null };
      if (typeof v !== "string") return { error: "descripcion debe ser texto" };
      const t = v.trim();
      if (t.length > 1000) return { error: "descripcion no puede superar los 1000 caracteres" };
      return { valor: t || null };
    },
  },
  precio_total: monto("precio_total", { obligatorio: true }),
  sena: monto("sena", { defecto: 0 }),
  fecha_ingreso: fechaHora("fecha_ingreso", HORA_INGRESO),
  fecha_egreso: fechaHora("fecha_egreso", HORA_EGRESO),
};
// Inquilinos
export const validarInquilino = middleware(REGLAS_INQUILINO, false);
export const validarCambios = middleware(REGLAS_INQUILINO, true);

// Propiedades
export const validarPropiedad = middleware(REGLAS_PROPIEDAD, false);
export const validarCambiosPropiedad = middleware(REGLAS_PROPIEDAD, true);

// Alquileres
export const validarAlquiler = middleware(REGLAS_ALQUILER, false);
export const validarCambiosAlquiler = middleware(REGLAS_ALQUILER, true);