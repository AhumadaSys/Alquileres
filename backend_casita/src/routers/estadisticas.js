import { Router } from "express";
import db from "../db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

const MS_DIA = 86_400_000;
const redondear = (n) => Math.round(n * 100) / 100;
const fechaUTC = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

const nuevosMeses = () =>
  Array.from({ length: 12 }, () => ({ noches: 0, ingresos: 0, ids: new Set() }));

// Reparte el precio del alquiler entre sus noches y suma cada noche al mes que corresponde.
// Cada noche pertenece al día en que empieza (la del día de ingreso cuenta, la del día de egreso no).
function acumular(meses, a, anio) {
  const inicio = fechaUTC(a.fecha_ingreso);
  const noches = Math.round((fechaUTC(a.fecha_egreso) - inicio) / MS_DIA);

  if (noches <= 0) {
    // Alquiler dentro del mismo día: sin noches, el importe va al mes de ingreso
    const d = new Date(inicio);
    if (d.getUTCFullYear() === anio) {
      const m = meses[d.getUTCMonth()];
      m.ingresos += a.precio_total;
      m.ids.add(a.id);
    }
    return;
  }

  const porNoche = a.precio_total / noches;
  for (let i = 0; i < noches; i++) {
    const d = new Date(inicio + i * MS_DIA);
    if (d.getUTCFullYear() !== anio) continue;
    const m = meses[d.getUTCMonth()];
    m.noches += 1;
    m.ingresos += porNoche;
    m.ids.add(a.id);
  }
}

// cantidad: número de propiedades consideradas (para calcular la ocupación)
function resumir(meses, anio, cantidad) {
  const diasAnio = (Date.UTC(anio + 1, 0, 1) - Date.UTC(anio, 0, 1)) / MS_DIA;

  const fila = ({ noches, ingresos, alquileres, dias }) => ({
    noches,
    alquileres,
    ingresos: redondear(ingresos),
    promedio_noche: noches > 0 ? redondear(ingresos / noches) : 0,
    ocupacion: cantidad > 0 ? redondear((noches / (dias * cantidad)) * 100) : 0,
  });

  const filas = meses.map((m, i) => ({
    mes: i + 1,
    ...fila({
      noches: m.noches,
      ingresos: m.ingresos,
      alquileres: m.ids.size,
      dias: new Date(Date.UTC(anio, i + 1, 0)).getUTCDate(),
    }),
  }));

  // En el total anual, un alquiler que cruza de mes se cuenta una sola vez
  const distintos = new Set(meses.flatMap((m) => [...m.ids]));
  const total = fila({
    noches: meses.reduce((s, m) => s + m.noches, 0),
    ingresos: meses.reduce((s, m) => s + m.ingresos, 0),
    alquileres: distintos.size,
    dias: diasAnio,
  });

  return { meses: filas, total };
}

// GET /api/estadisticas?anio=2026
router.get("/", (req, res) => {
  const anio = req.query.anio === undefined ? new Date().getFullYear() : Number(req.query.anio);
  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    return res.status(400).json({ error: "anio inválido" });
  }

  const propiedades = db.prepare("SELECT id, nombre FROM propiedades ORDER BY nombre").all();
  const alquileres = db
    .prepare(
      `SELECT id, propiedad_id, precio_total, fecha_ingreso, fecha_egreso
       FROM alquileres
       WHERE fecha_egreso > @desde AND fecha_ingreso < @hasta`
    )
    .all({ desde: `${anio}-01-01T00:00`, hasta: `${anio + 1}-01-01T00:00` });

  const general = nuevosMeses();
  const porPropiedad = new Map(propiedades.map((p) => [p.id, nuevosMeses()]));

  for (const a of alquileres) {
    acumular(general, a, anio);
    const meses = porPropiedad.get(a.propiedad_id);
    if (meses) acumular(meses, a, anio);
  }

  res.json({
    anio,
    propiedades: propiedades.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      ...resumir(porPropiedad.get(p.id), anio, 1),
    })),
    general: resumir(general, anio, propiedades.length),
  });
});

export default router;