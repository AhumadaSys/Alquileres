export const CALIFICACIONES = ["Mala", "Buena", "Excelente", "Revisión"];

const texto = (v) => (typeof v === "string" ? v.trim() : "");
const sinAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const calificacionPorClave = new Map(CALIFICACIONES.map((c) => [sinAcentos(c), c]));

// Cada regla devuelve { valor } o { error }
const REGLAS = {
  nombre: {
    obligatorio: true,
    validar: (v) => (texto(v) ? { valor: texto(v) } : { error: "nombre no puede estar vacío" }),
  },
  apellido: {
    obligatorio: true,
    validar: (v) => (texto(v) ? { valor: texto(v) } : { error: "apellido no puede estar vacío" }),
  },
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
  cantidad_personas: {
    obligatorio: true,
    validar: (v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 100
        ? { valor: n }
        : { error: "cantidad_personas debe ser un entero entre 1 y 100" };
    },
  },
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

function procesar(body, parcial) {
  const errores = [];
  const datos = {};

  for (const [campo, regla] of Object.entries(REGLAS)) {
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

function middleware(parcial) {
  return (req, res, next) => {
    const { errores, datos } = procesar(req.body ?? {}, parcial);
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

export const validarInquilino = middleware(false); // POST: campos obligatorios + defaults
export const validarCambios = middleware(true); // PATCH: solo lo que se envía