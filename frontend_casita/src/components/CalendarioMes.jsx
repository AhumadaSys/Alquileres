import { useMemo } from "react";
import { aISO, diasDeGrilla } from "../utils/fechas.js";
import { colorAlquiler } from "../utils/colores.js";

const SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const LIBRE = "#ffffff";

// am: alquiler que ocupa la mañana del día (sale ese día o sigue)
// pm: alquiler que ocupa la tarde (entra ese día o sigue)
function estadoDia(iso, alquileres) {
  let am = null;
  let pm = null;
  for (const a of alquileres) {
    const ini = a.fecha_ingreso.slice(0, 10);
    const fin = a.fecha_egreso.slice(0, 10);
    if (ini < iso && iso <= fin) am = a;
    if (ini <= iso && iso < fin) pm = a;
    if (ini === fin && iso === ini) pm = pm ?? a; // alquiler dentro del mismo día
  }
  return { am, pm };
}

export default function CalendarioMes({ anio, mes, alquileres, onDia }) {
  const dias = useMemo(() => diasDeGrilla(anio, mes), [anio, mes]);
  const hoy = aISO(new Date());

  return (
    <div className="calendario">
      <div className="calendario__semana">
        {SEMANA.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="calendario__grilla">
        {dias.map((d) => {
          const { am, pm } = estadoDia(d.iso, alquileres);
          const mostrarNombre =
            pm && (pm.fecha_ingreso.slice(0, 10) === d.iso || d.diaSemana === 0 || d.dia === 1);

          const detalle = [
            am && `Hasta las 10:00: ${am.inquilino_apellido}`,
            pm && `Desde las 12:00: ${pm.inquilino_apellido}`,
            !am && !pm && "Libre",
          ]
            .filter(Boolean)
            .join("\n");

          const clases = [
            "dia",
            !d.delMes && "dia--fuera",
            d.iso === hoy && "dia--hoy",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <button
              key={d.iso}
              type="button"
              className={clases}
              style={{
                "--am": am ? colorAlquiler(am.id) : LIBRE,
                "--pm": pm ? colorAlquiler(pm.id) : LIBRE,
              }}
              title={detalle}
              onClick={() => onDia(d.iso, { am, pm })}
            >
              <span className="dia__numero">{d.dia}</span>
              {mostrarNombre && <span className="dia__etiqueta">{pm.inquilino_apellido}</span>}
            </button>
          );
        })}
      </div>

      <p className="calendario__ayuda">
        Cada día se divide en diagonal: arriba a la izquierda la mañana (salida hasta las 10:00) y
        abajo a la derecha la tarde (ingreso desde las 12:00). Blanco significa libre.
      </p>
    </div>
  );
}