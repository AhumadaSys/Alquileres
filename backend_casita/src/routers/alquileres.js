import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middlewares/auth.js";
import {
  validarId,
  validarAlquiler,
  validarCambiosAlquiler,
  REGLAS_ALQUILER,
} from "../middlewares/validar.js";

const router = Router();
router.use(requireAuth);

const SELECT_ALQUILER = `
  SELECT a.*, ROUND(a.precio_total - a.sena, 2) AS saldo,
         p.nombre AS propiedad_nombre,
         i.nombre AS inquilino_nombre, i.apellido AS inquilino_apellido
  FROM alquileres a
  JOIN propiedades p ON p.id = a.propiedad_id
  JOIN inquilinos i ON i.id = a.inquilino_id`;

const obtener = (id) => db.prepare(`${SELECT_ALQUILER} WHERE a.id = ?`).get(id);

// Alquileres de la propiedad que pisan el rango [ingreso, egreso).
// Se comparan fecha y hora exactas: un egreso a las 10:00 no choca con un ingreso a las 12:00 del mismo día.
function buscarConflictos(propiedadId, ingreso, egreso, excluirId = 0) {
  return db
    .prepare(
      `SELECT a.id, a.fecha_ingreso, a.fecha_egreso,
              i.nombre AS inquilino_nombre, i.apellido AS inquilino_apellido
       FROM alquileres a
       JOIN inquilinos i ON i.id = a.inquilino_id
       WHERE a.propiedad_id = @propiedadId AND a.id != @excluirId
         AND a.fecha_ingreso < @egreso AND a.fecha_egreso > @ingreso
       ORDER BY a.fecha_ingreso`
    )
    .all({ propiedadId, excluirId, ingreso, egreso });
}

// Reglas que cruzan campos. Devuelve null si todo está bien, o { status, body }
function revisar(d, excluirId = 0) {
  const detalles = [];
  if (d.fecha_egreso <= d.fecha_ingreso) detalles.push("fecha_egreso debe ser posterior a fecha_ingreso");
  if (d.sena > d.precio_total) detalles.push("sena no puede superar el precio_total");
  if (detalles.length) return { status: 400, body: { error: "Datos inválidos", detalles } };

  const propiedad = db.prepare("SELECT capacidad FROM propiedades WHERE id = ?").get(d.propiedad_id);
  if (!propiedad) return { status: 404, body: { error: "Propiedad no encontrada" } };

  if (!db.prepare("SELECT 1 FROM inquilinos WHERE id = ?").get(d.inquilino_id)) {
    return { status: 404, body: { error: "Inquilino no encontrado" } };
  }

  if (d.cantidad_personas > propiedad.capacidad) {
    return {
      status: 400,
      body: { error: `La propiedad admite como máximo ${propiedad.capacidad} personas` },
    };
  }

  const conflictos = buscarConflictos(d.propiedad_id, d.fecha_ingreso, d.fecha_egreso, excluirId);
  if (conflictos.length) {
    return {
      status: 409,
      body: { error: "La propiedad no está disponible en esas fechas", conflictos },
    };
  }
  return null;
}

// Disponibilidad: ?propiedad_id=1&fecha_ingreso=2026-12-20&fecha_egreso=2026-12-27
// (va antes de /:id para que no lo capture esa ruta)
router.get("/disponibilidad", (req, res) => {
  const r = {
    propiedad_id: REGLAS_ALQUILER.propiedad_id.validar(req.query.propiedad_id),
    fecha_ingreso: REGLAS_ALQUILER.fecha_ingreso.validar(req.query.fecha_ingreso),
    fecha_egreso: REGLAS_ALQUILER.fecha_egreso.validar(req.query.fecha_egreso),
  };
  const detalles = Object.values(r).filter((x) => x.error).map((x) => x.error);
  if (detalles.length) return res.status(400).json({ error: "Datos inválidos", detalles });

  const propiedadId = r.propiedad_id.valor;
  const ingreso = r.fecha_ingreso.valor;
  const egreso = r.fecha_egreso.valor;

  if (egreso <= ingreso) {
    return res.status(400).json({ error: "fecha_egreso debe ser posterior a fecha_ingreso" });
  }
  if (!db.prepare("SELECT 1 FROM propiedades WHERE id = ?").get(propiedadId)) {
    return res.status(404).json({ error: "Propiedad no encontrada" });
  }
    let excluirId = 0;
  if (req.query.excluir_id !== undefined) {
    excluirId = Number(req.query.excluir_id);
    if (!Number.isInteger(excluirId) || excluirId <= 0) {
      return res.status(400).json({ error: "excluir_id inválido" });
    }
  }

    const conflictos = buscarConflictos(propiedadId, ingreso, egreso, excluirId);
  res.json({
    disponible: conflictos.length === 0,
    fecha_ingreso: ingreso,
    fecha_egreso: egreso,
    conflictos,
  });
});

// Listado / calendario: ?propiedad_id=1&desde=2026-12-01&hasta=2026-12-31 (todos opcionales)
router.get("/", (req, res) => {
  const condiciones = [];
  const params = {};
  const { propiedad_id, inquilino_id, desde, hasta } = req.query;

  for (const [nombre, valor] of [["propiedad_id", propiedad_id], ["inquilino_id", inquilino_id]]) {
    if (valor === undefined) continue;
    const n = Number(valor);
    if (!Number.isInteger(n) || n <= 0) return res.status(400).json({ error: `${nombre} inválido` });
    condiciones.push(`a.${nombre} = @${nombre}`); // nombre sale de la lista fija de arriba
    params[nombre] = n;
  }

  const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  if (desde !== undefined) {
    if (typeof desde !== "string" || !FECHA.test(desde)) {
      return res.status(400).json({ error: "desde debe tener formato YYYY-MM-DD" });
    }
    condiciones.push("a.fecha_egreso > @desde");
    params.desde = `${desde}T00:00`;
  }
  if (hasta !== undefined) {
    if (typeof hasta !== "string" || !FECHA.test(hasta)) {
      return res.status(400).json({ error: "hasta debe tener formato YYYY-MM-DD" });
    }
    condiciones.push("a.fecha_ingreso < @hasta");
    params.hasta = `${hasta}T23:59`;
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
  res.json(db.prepare(`${SELECT_ALQUILER} ${where} ORDER BY a.fecha_ingreso`).all(params));
});

// Obtener uno
router.get("/:id", validarId, (req, res) => {
  const alquiler = obtener(req.id);
  if (!alquiler) return res.status(404).json({ error: "Alquiler no encontrado" });
  res.json(alquiler);
});

// Crear
router.post("/", validarAlquiler, (req, res, next) => {
  try {
    const error = revisar(req.datos);
    if (error) return res.status(error.status).json(error.body);

    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO alquileres
           (propiedad_id, inquilino_id, cantidad_personas, descripcion,
            precio_total, sena, fecha_ingreso, fecha_egreso)
         VALUES
           (@propiedad_id, @inquilino_id, @cantidad_personas, @descripcion,
            @precio_total, @sena, @fecha_ingreso, @fecha_egreso)`
      )
      .run(req.datos);
    res.status(201).json(obtener(lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

// Modificar solo los campos enviados (se revalida todo con los datos resultantes)
router.patch("/:id", validarId, validarCambiosAlquiler, (req, res, next) => {
  try {
    const actual = db.prepare("SELECT * FROM alquileres WHERE id = ?").get(req.id);
    if (!actual) return res.status(404).json({ error: "Alquiler no encontrado" });

    const error = revisar({ ...actual, ...req.datos }, req.id);
    if (error) return res.status(error.status).json(error.body);

    const claves = Object.keys(req.datos); // solo claves definidas en validar.js, nunca del usuario
    const set = claves.map((c) => `${c} = @${c}`).join(", ");
    db.prepare(`UPDATE alquileres SET ${set} WHERE id = @id`).run({ ...req.datos, id: req.id });
    res.json(obtener(req.id));
  } catch (err) {
    next(err);
  }
});

// Eliminar
router.delete("/:id", validarId, (req, res) => {
  const { changes } = db.prepare("DELETE FROM alquileres WHERE id = ?").run(req.id);
  if (changes === 0) return res.status(404).json({ error: "Alquiler no encontrado" });
  res.status(204).end();
});

export default router;