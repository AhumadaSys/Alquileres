import jwt from "jsonwebtoken";
import db from "../db.js";
import { JWT_SECRET } from "../config.js";

const obtenerAdmin = db.prepare("SELECT usuario, version FROM administrador WHERE id = 1");

export function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: "No autenticado" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const admin = obtenerAdmin.get();
    // Si cambió el usuario o la contraseña, los tokens anteriores dejan de valer
    if (!admin || payload.v !== admin.version) throw new Error("sesión desactualizada");
    req.admin = { sub: admin.usuario };
    next();
  } catch {
    res.status(401).json({ error: "Sesión inválida o expirada" });
  }
}