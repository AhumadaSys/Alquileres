import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import db from "../db.js";
import { JWT_SECRET, IS_PROD } from "../config.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax",
  secure: IS_PROD,
};

const limitador = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Demasiados intentos, probá de nuevo en 15 minutos" },
  });
const loginLimiter = limitador();
const credencialesLimiter = limitador();

const obtenerAdmin = db.prepare(
  "SELECT usuario, password_hash, version FROM administrador WHERE id = 1"
);

function iniciarSesion(res, usuario, version) {
  const token = jwt.sign({ sub: usuario, v: version }, JWT_SECRET, { expiresIn: "8h" });
  res.cookie("token", token, { ...cookieOpts, maxAge: 8 * 60 * 60 * 1000 });
}

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const { usuario, password } = req.body ?? {};
    if (typeof usuario !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "usuario y password son obligatorios" });
    }

    const admin = obtenerAdmin.get();
    // Se compara siempre el hash para no filtrar si el usuario existe por tiempos de respuesta
    const passOk = await bcrypt.compare(password, admin.password_hash);
    if (usuario !== admin.usuario || !passOk) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    iniciarSesion(res, admin.usuario, admin.version);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", cookieOpts);
  res.json({ ok: true });
});

// Útil para que el frontend verifique si la sesión sigue activa
router.get("/me", requireAuth, (req, res) => {
  res.json({ usuario: req.admin.sub });
});

// Cambiar usuario y/o contraseña. Body: { password_actual, usuario_nuevo?, password_nueva? }
router.patch("/credenciales", requireAuth, credencialesLimiter, async (req, res, next) => {
  try {
    const { password_actual, usuario_nuevo, password_nueva } = req.body ?? {};
    const detalles = [];

    if (typeof password_actual !== "string" || !password_actual) {
      detalles.push("password_actual es obligatoria");
    }

    let usuario = null;
    if (usuario_nuevo !== undefined) {
      usuario = typeof usuario_nuevo === "string" ? usuario_nuevo.trim() : "";
      if (!/^[\w.@-]{3,50}$/.test(usuario)) {
        detalles.push(
          "usuario_nuevo debe tener entre 3 y 50 caracteres (letras, números, punto, guion, guion bajo o @)"
        );
      }
    }

    if (password_nueva !== undefined) {
      if (
        typeof password_nueva !== "string" ||
        password_nueva.length < 8 ||
        Buffer.byteLength(password_nueva) > 72
      ) {
        detalles.push("password_nueva debe tener entre 8 y 72 caracteres");
      } else if (password_nueva === password_actual) {
        detalles.push("password_nueva debe ser distinta a la actual");
      }
    }

    if (usuario === null && password_nueva === undefined) {
      detalles.push("Indicá usuario_nuevo, password_nueva o ambos");
    }
    if (detalles.length) return res.status(400).json({ error: "Datos inválidos", detalles });

    const admin = obtenerAdmin.get();
    if (!(await bcrypt.compare(password_actual, admin.password_hash))) {
      return res.status(403).json({ error: "La contraseña actual es incorrecta" });
    }

    const nuevoUsuario = usuario ?? admin.usuario;
    const nuevoHash =
      password_nueva !== undefined ? await bcrypt.hash(password_nueva, 10) : admin.password_hash;

    // Sube la versión: invalida todas las sesiones anteriores
    const { changes } = db
      .prepare(
        `UPDATE administrador
         SET usuario = ?, password_hash = ?, version = version + 1
         WHERE id = 1 AND version = ?`
      )
      .run(nuevoUsuario, nuevoHash, admin.version);
    if (changes === 0) {
      return res.status(409).json({ error: "Los datos cambiaron mientras se guardaban, volvé a intentar" });
    }

    // La sesión actual se renueva para que no se cierre
    iniciarSesion(res, nuevoUsuario, admin.version + 1);
    res.json({ ok: true, usuario: nuevoUsuario });
  } catch (err) {
    next(err);
  }
});

export default router;