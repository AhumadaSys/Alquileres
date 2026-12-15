export const CALIFICACIONES = ["Mala", "Buena", "Excelente", "Revisión"];

const CLASES = {
  Mala: "mala",
  Buena: "buena",
  Excelente: "excelente",
  Revisión: "revision",
};

export const claseCalificacion = (calificacion) =>
  `calificacion calificacion--${CLASES[calificacion] ?? "buena"}`;