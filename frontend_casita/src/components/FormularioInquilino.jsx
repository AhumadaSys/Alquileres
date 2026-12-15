import { useState } from "react";
import MensajeError from "./MensajeError.jsx";
import { CALIFICACIONES } from "../utils/calificaciones.js";

const MAX_TELEFONOS = 5;

// Id propio para cada input de teléfono (evita problemas de keys al quitar filas)
let siguienteId = 0;
const nuevoTelefono = (valor = "") => ({ id: siguienteId++, valor });

export default function FormularioInquilino({ inicial, textoBoton, onGuardar, onCancelar }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? "");
  const [apellido, setApellido] = useState(inicial?.apellido ?? "");
  const [telefonos, setTelefonos] = useState(() =>
    (inicial?.telefonos?.length ? inicial.telefonos : [""]).map(nuevoTelefono)
  );
  const [cantidad, setCantidad] = useState(String(inicial?.cantidad_personas ?? 1));
  const [calificacion, setCalificacion] = useState(inicial?.calificacion ?? "Buena");
  const [nota, setNota] = useState(inicial?.nota ?? "");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cambiarTelefono = (id, valor) =>
    setTelefonos((lista) => lista.map((t) => (t.id === id ? { ...t, valor } : t)));
  const quitarTelefono = (id) => setTelefonos((lista) => lista.filter((t) => t.id !== id));
  const agregarTelefono = () => setTelefonos((lista) => [...lista, nuevoTelefono()]);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await onGuardar({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        telefonos: telefonos.map((t) => t.valor.trim()).filter(Boolean),
        cantidad_personas: Number(cantidad),
        calificacion,
        nota: nota.trim(),
      });
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <div className="formulario__fila">
        <label className="campo">
          Nombre
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={200}
            autoFocus
            required
          />
        </label>

        <label className="campo">
          Apellido
          <input
            type="text"
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
            maxLength={200}
            required
          />
        </label>
      </div>

      <div className="campo">
        <span>Teléfonos</span>
        {telefonos.map((t, i) => (
          <div key={t.id} className="telefono-fila">
            <input
              type="tel"
              value={t.valor}
              onChange={(e) => cambiarTelefono(t.id, e.target.value)}
              aria-label={`Teléfono ${i + 1}`}
              placeholder="3515551234"
              required={i === 0}
            />
            <button
              type="button"
              className="boton boton--secundario boton--chico"
              onClick={() => quitarTelefono(t.id)}
              disabled={telefonos.length === 1}
              aria-label={`Quitar teléfono ${i + 1}`}
            >
              ×
            </button>
          </div>
        ))}
        {telefonos.length < MAX_TELEFONOS && (
          <button
            type="button"
            className="boton boton--secundario boton--chico boton--auto"
            onClick={agregarTelefono}
          >
            + Agregar teléfono
          </button>
        )}
      </div>

      <div className="formulario__fila">
        <label className="campo">
          Cantidad total de personas
          <input
            type="number"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            min={1}
            max={100}
            required
          />
        </label>

        <label className="campo">
          Calificación
          <select value={calificacion} onChange={(e) => setCalificacion(e.target.value)}>
            {CALIFICACIONES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="campo">
        Nota (opcional)
        <textarea
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          maxLength={1000}
          rows={3}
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