import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middlewares/auth.js";
import { validarId, validarInquilino, validarCambios } from "../middlewares/validar.js";

const router = Router();
router.use(requireAuth);

const insertarInquilino = db.prepare(
  `INSERT INTO inquilinos (nombre, apellido, nota, calificacion, cantidad_personas)
   VALUES (@nombre, @apellido, @nota, @calificacion, @cantidad_personas)`
);
const insertarTelefono = db.prepare(
  "INSERT INTO inquilino_telefonos (inquilino_id, telefono) VALUES (?, ?)"
);
const borrarTelefonos = db.prepare("DELETE FROM inquilino_telefonos WHERE inquilino_id = ?");

// Devuelve los inquilinos con su array de teléfonos
function conTelefonos(filas) {
  const telefonos = db
    .prepare("SELECT inquilino_id, telefono FROM inquilino_telefonos ORDER BY id")
    .all();
  const porInquilino = new Map();
  for (const { inquilino_id, telefono } of telefonos) {
    if (!porInquilino.has(inquilino_id)) porInquilino.set(inquilino_id, []);
    porInquilino.get(inquilino_id).push(telefono);
  }
  return filas.map((f) => ({ ...f, telefonos: porInquilino.get(f.id) ?? [] }));
}

function obtener(id) {
  const fila = db.prepare("SELECT * FROM inquilinos WHERE id = ?").get(id);
  return fila ? conTelefonos([fila])[0] : null;
}

// Listar (búsqueda opcional: ?q=perez o ?q=351...)
router.get("/", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const filas = q
    ? db
        .prepare(
          `SELECT * FROM inquilinos i
           WHERE i.nombre LIKE @q OR i.apellido LIKE @q
              OR EXISTS (SELECT 1 FROM inquilino_telefonos t
                         WHERE t.inquilino_id = i.id AND t.telefono LIKE @q)
           ORDER BY i.apellido, i.nombre`
        )
        .all({ q: `%${q}%` })
    : db.prepare("SELECT * FROM inquilinos ORDER BY apellido, nombre").all();
  res.json(conTelefonos(filas));
});

// Obtener uno
router.get("/:id", validarId, (req, res) => {
  const inquilino = obtener(req.id);
  if (!inquilino) return res.status(404).json({ error: "Inquilino no encontrado" });
  res.json(inquilino);
});

// Crear
const crear = db.transaction((datos) => {
  const { lastInsertRowid } = insertarInquilino.run(datos);
  for (const tel of datos.telefonos) insertarTelefono.run(lastInsertRowid, tel);
  return Number(lastInsertRowid);
});

router.post("/", validarInquilino, (req, res, next) => {
  try {
    res.status(201).json(obtener(crear(req.datos)));
  } catch (err) {
    next(err);
  }
});

// Modificar solo los campos enviados
const modificar = db.transaction((id, datos) => {
  if (!db.prepare("SELECT 1 FROM inquilinos WHERE id = ?").get(id)) return false;

  const { telefonos, ...campos } = datos;
  const claves = Object.keys(campos); // solo claves definidas en REGLAS (validar.js), nunca del usuario
  if (claves.length) {
    const set = claves.map((c) => `${c} = @${c}`).join(", ");
    db.prepare(`UPDATE inquilinos SET ${set} WHERE id = @id`).run({ ...campos, id });
  }

  if (telefonos) {
    borrarTelefonos.run(id);
    for (const tel of telefonos) insertarTelefono.run(id, tel);
  }
  return true;
});

router.patch("/:id", validarId, validarCambios, (req, res, next) => {
  try {
    if (!modificar(req.id, req.datos)) {
      return res.status(404).json({ error: "Inquilino no encontrado" });
    }
    res.json(obtener(req.id));
  } catch (err) {
    next(err);
  }
});

// Eliminar (los teléfonos se borran solos por ON DELETE CASCADE)
router.delete("/:id", validarId, (req, res, next) => {
  try {
    const { changes } = db.prepare("DELETE FROM inquilinos WHERE id = ?").run(req.id);
    if (changes === 0) return res.status(404).json({ error: "Inquilino no encontrado" });
    res.status(204).end();
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      return res.status(409).json({ error: "No se puede eliminar: el inquilino tiene alquileres registrados" });
    }
    next(err);
  }
});

export default router;