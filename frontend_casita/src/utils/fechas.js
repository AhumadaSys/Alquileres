const pad = (n) => String(n).padStart(2, "0");

// Date → "YYYY-MM-DD" con la fecha local (sin desfasajes de zona horaria)
export const aISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Días de la grilla de un mes (semanas completas, de lunes a domingo). mes: 0-11
export function diasDeGrilla(anio, mes) {
  const offset = (new Date(anio, mes, 1).getDay() + 6) % 7; // lunes = 0
  const diasDelMes = new Date(anio, mes + 1, 0).getDate();
  const total = Math.ceil((offset + diasDelMes) / 7) * 7;

  return Array.from({ length: total }, (_, i) => {
    const d = new Date(anio, mes, 1 - offset + i);
    return { iso: aISO(d), dia: d.getDate(), delMes: d.getMonth() === mes, diaSemana: i % 7 };
  });
}

export function tituloMes(anio, mes) {
  const t = new Date(anio, mes, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// "2026-12-28T12:00" → "28/12/2026 12:00"
export function formatoCorto(fechaHora) {
  const [fecha, hora] = fechaHora.split("T");
  const [y, m, d] = fecha.split("-");
  return `${d}/${m}/${y} ${hora}`;
}

export function noches(desde, hasta) {
  const [y1, m1, d1] = desde.split("-").map(Number);
  const [y2, m2, d2] = hasta.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

const formatoDinero = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const dinero = (n) => formatoDinero.format(n);

export const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];