export default function GraficoBarras({ datos, formato }) {
  const max = Math.max(...datos.map((d) => d.valor), 0);

  return (
    <div className="grafico" role="img" aria-label="Gráfico de ingresos por mes">
      {datos.map((d) => (
        <div key={d.etiqueta} className="grafico__columna" title={`${d.etiqueta}: ${formato(d.valor)}`}>
          <div className="grafico__zona">
            <div
              className="grafico__barra"
              style={{ height: max > 0 ? `${(d.valor / max) * 100}%` : "0%" }}
            />
          </div>
          <span className="grafico__etiqueta">{d.etiqueta}</span>
        </div>
      ))}
    </div>
  );
}