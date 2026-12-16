import { useEffect, useState } from "react";
import { obtenerEstadisticas } from "../api/estadisticas.js";
import GraficoBarras from "../components/GraficoBarras.jsx";
import { MESES, dinero } from "../utils/fechas.js";

const formatoNumero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const porcentaje = (n) => `${formatoNumero.format(n)} %`;
const promedio = (fila) => (fila.noches > 0 ? dinero(fila.promedio_noche) : "—");

export default function Estadisticas() {
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState("general"); // "general" | id de propiedad

  useEffect(() => {
    let activo = true;
    obtenerEstadisticas(anio)
      .then((d) => {
        if (!activo) return;
        setDatos(d);
        setError("");
      })
      .catch((err) => activo && setError(err.message));
    return () => {
      activo = false;
    };
  }, [anio]);

  const listo = datos?.anio === anio;
  const propiedad = listo && vista !== "general" ? datos.propiedades.find((p) => p.id === vista) : null;
  const esGeneral = !propiedad;
  const seleccion = listo ? (propiedad ?? datos.general) : null;

  return (
    <section>
      <div className="pagina__cabecera">
        <h1>Estadísticas</h1>
        <div className="selector-anio">
          <button className="boton boton--secundario boton--chico" onClick={() => setAnio((a) => a - 1)} aria-label="Año anterior">
            ‹
          </button>
          <strong>{anio}</strong>
          <button className="boton boton--secundario boton--chico" onClick={() => setAnio((a) => a + 1)} aria-label="Año siguiente">
            ›
          </button>
        </div>
      </div>

      {error && <p className="mensaje-error">{error}</p>}
      {!listo && !error && <p className="estado-carga">Cargando…</p>}

      {listo && (
        <>
          <div className="pestanas" role="tablist" aria-label="Vista">
            <button
              type="button"
              role="tab"
              aria-selected={esGeneral}
              className={esGeneral ? "pestana pestana--activa" : "pestana"}
              onClick={() => setVista("general")}
            >
              General
            </button>
            {datos.propiedades.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={propiedad?.id === p.id}
                className={propiedad?.id === p.id ? "pestana pestana--activa" : "pestana"}
                onClick={() => setVista(p.id)}
              >
                {p.nombre}
              </button>
            ))}
          </div>

          <div className="resumen">
            <div className="tarjeta resumen__item">
              <span>Ingresos {anio}</span>
              <strong>{dinero(seleccion.total.ingresos)}</strong>
            </div>
            <div className="tarjeta resumen__item">
              <span>Noches ocupadas</span>
              <strong>{seleccion.total.noches}</strong>
            </div>
            <div className="tarjeta resumen__item">
              <span>Alquileres</span>
              <strong>{seleccion.total.alquileres}</strong>
            </div>
            <div className="tarjeta resumen__item">
              <span>Promedio por noche</span>
              <strong>{promedio(seleccion.total)}</strong>
            </div>
            <div className="tarjeta resumen__item">
              <span>Ocupación anual</span>
              <strong>{porcentaje(seleccion.total.ocupacion)}</strong>
            </div>
          </div>

          <div className="tarjeta">
            <h2 className="subtitulo subtitulo--primero">Ingresos por mes</h2>
            <GraficoBarras
              datos={seleccion.meses.map((m) => ({
                etiqueta: MESES[m.mes - 1].slice(0, 3),
                valor: m.ingresos,
              }))}
              formato={dinero}
            />
          </div>

          <div className="tarjeta tabla-contenedor tabla-estadisticas">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th className="num">Ingresos</th>
                  <th className="num">Promedio por noche</th>
                  <th className="num">Noches</th>
                  <th className="num">Ocupación</th>
                  <th className="num">Alquileres</th>
                  {esGeneral &&
                    datos.propiedades.map((p) => (
                      <th key={p.id} className="num col-propiedad">
                        {p.nombre}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {seleccion.meses.map((f, i) => (
                  <tr key={f.mes} className={f.noches === 0 && f.ingresos === 0 ? "fila--vacia" : ""}>
                    <td>{MESES[i]}</td>
                    <td className="num">{dinero(f.ingresos)}</td>
                    <td className="num">{promedio(f)}</td>
                    <td className="num">{f.noches}</td>
                    <td className="num">{porcentaje(f.ocupacion)}</td>
                    <td className="num">{f.alquileres}</td>
                    {esGeneral &&
                      datos.propiedades.map((p) => (
                        <td key={p.id} className="num col-propiedad">
                          {dinero(p.meses[i].ingresos)}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total {anio}</td>
                  <td className="num">{dinero(seleccion.total.ingresos)}</td>
                  <td className="num">{promedio(seleccion.total)}</td>
                  <td className="num">{seleccion.total.noches}</td>
                  <td className="num">{porcentaje(seleccion.total.ocupacion)}</td>
                  <td className="num">{seleccion.total.alquileres}</td>
                  {esGeneral &&
                    datos.propiedades.map((p) => (
                      <td key={p.id} className="num col-propiedad">
                        {dinero(p.total.ingresos)}
                      </td>
                    ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="ayuda">
            Los ingresos se reparten por noche: un alquiler que cruza de mes se divide en proporción
            a las noches de cada mes. Cada noche cuenta en el día en que empieza (la del día de
            ingreso sí, la del día de egreso no). Un alquiler se cuenta en cada mes en que tiene al
            menos una noche, y una sola vez en el total anual. La ocupación es noches ocupadas sobre
            noches disponibles
            {esGeneral ? " entre todas las propiedades" : ""}.
          </p>
        </>
      )}
    </section>
  );
}