import { useState } from "react";
import MensajeError from "./MensajeError.jsx";

export default function FormularioPropiedad({ inicial, textoBoton, onGuardar, onCancelar }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [capacidad, setCapacidad] = useState(String(inicial?.capacidad ?? ""));
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await onGuardar({
        nombre: nombre.trim(),
        capacidad: Number(capacidad),
        descripcion: descripcion.trim(),
      });
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <label className="campo">
        Nombre
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={100}
          placeholder="Cabaña 1"
          autoFocus
          required
        />
      </label>

      <label className="campo">
        Capacidad (personas)
        <input
          type="number"
          value={capacidad}
          onChange={(e) => setCapacidad(e.target.value)}
          min={1}
          max={100}
          required
        />
      </label>

      <label className="campo">
        Descripción
        <textarea
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={2000}
          rows={4}
          required
        />
      </label>

      <MensajeError error={error} />

      <div className="acciones acciones--derecha">
        <button type="button" className="boton boton--secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : textoBoton}
        </button>
      </div>
    </form>
  );
}