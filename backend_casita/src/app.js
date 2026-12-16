import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./routers/auth.js";
import inquilinosRouter from "./routers/inquilinos.js";
import propiedadesRouter from "./routers/propiedades.js";
import alquileresRouter from "./routers/alquileres.js";
import estadisticasRouter from "./routers/estadisticas.js";


const app = express();

app.disable("x-powered-by");

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Healthcheck
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "Gestión web de alquileres" });
});

// Acá van a ir las rutas:
// app.use("/api/auth", authRoutes);
// app.use("/api/inquilinos", inquilinosRoutes);
// app.use("/api/propiedades", propiedadesRoutes);
// app.use("/api/alquileres", alquileresRoutes);

app.use(cookieParser());

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "Gestión web de alquileres" });
});

app.use("/api/auth", authRouter);
app.use("/api/inquilinos", inquilinosRouter);
app.use("/api/propiedades", propiedadesRouter);
app.use("/api/alquileres", alquileresRouter);
app.use("/api/estadisticas", estadisticasRouter);

// 404
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// Manejador de errores
app.use((err, req, res, next) => {
  // JSON malformado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON inválido" });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    error: status >= 500 && process.env.NODE_ENV === "production"
      ? "Error interno del servidor"
      : err.message || "Error interno del servidor",
  });
});

export default app;