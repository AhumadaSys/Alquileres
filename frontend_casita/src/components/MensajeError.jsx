export default function MensajeError({ error }) {
  if (!error) return null;
  const detalles = error.datos?.detalles;

  return (
    <div className="mensaje-error" role="alert">
      <p>{error.message}</p>
      {Array.isArray(detalles) && (
        <ul>
          {detalles.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}