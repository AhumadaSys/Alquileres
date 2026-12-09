import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { ADMIN_USER, ADMIN_PASSWORD_HASH, JWT_SECRET, IS_PROD } from "../config.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

const cookieOpts = {
  httpOnly: true,
  sameSite: "lax",
  secure: IS_PROD,
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiados intentos, probá de nuevo en 15 minutos" },
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const { usuario, password } = req.body ?? {};
    if (typeof usuario !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "usuario y password son obligatorios" });
    }

    // Se compara siempre el hash para no filtrar si el usuario existe por tiempos de respuesta
    const passOk = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
    if (usuario !== ADMIN_USER || !passOk) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const token = jwt.sign({ sub: ADMIN_USER }, JWT_SECRET, { expiresIn: "8h" });
    res.cookie("token", token, { ...cookieOpts, maxAge: 8 * 60 * 60 * 1000 });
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

export default router;