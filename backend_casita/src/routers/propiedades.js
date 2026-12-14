import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middlewares/auth.js";
import {
  validarId,
  validarPropiedad,
  validarCambiosPropiedad,
} from "../middlewares/validar.js";

const router = Router();
router.use(requireAuth);

const obtener = (id) => db.prepare("SELECT * FROM propiedades WHERE id = ?").get(id);

function manejarError(err, res, next) {
  if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(409).json({ error: "Ya existe una propiedad con ese nombre" });
  }
  next(err);
}

// Listar
router.get("/", (req, res) => {
  res.json(db.prepare("SELECT * FROM propiedades ORDER BY nombre").all());
});

// Obtener una
router.get("/:id", validarId, (req, res) => {
  const propiedad = obtener(req.id);
  if (!propiedad) return res.status(404).json({ error: "Propiedad no encontrada" });
  res.json(propiedad);
});

// Crear
router.post("/", validarPropiedad, (req, res, next) => {
  try {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO propiedades (nombre, capacidad, descripcion)
         VALUES (@nombre, @capacidad, @descripcion)`
      )
      .run(req.datos);
    res.status(201).json(obtener(lastInsertRowid));
  } catch (err) {
    manejarError(err, res, next);
  }
});

// Modificar solo los campos enviados
router.patch("/:id", validarId, validarCambiosPropiedad, (req, res, next) => {
  try {
    const claves = Object.keys(req.datos); // solo claves definidas en validar.js, nunca del usuario
    const set = claves.map((c) => `${c} = @${c}`).join(", ");
    const { changes } = db
      .prepare(`UPDATE propiedades SET ${set} WHERE id = @id`)
      .run({ ...req.datos, id: req.id });
    if (changes === 0) return res.status(404).json({ error: "Propiedad no encontrada" });
    res.json(obtener(req.id));
  } catch (err) {
    manejarError(err, res, next);
  }
});

// Eliminar
router.delete("/:id", validarId, (req, res, next) => {
  try {
    const { changes } = db.prepare("DELETE FROM propiedades WHERE id = ?").run(req.id);
    if (changes === 0) return res.status(404).json({ error: "Propiedad no encontrada" });
    res.status(204).end();
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      return res.status(409).json({ error: "No se puede eliminar: la propiedad tiene alquileres registrados" });
    }
    next(err);
  }
});
export default router;