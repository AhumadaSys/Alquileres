import { useState } from "react";
import Modal from "./Modal.jsx";
import MensajeError from "./MensajeError.jsx";

export default function ModalConfirmar({ titulo, mensaje, textoBoton = "Eliminar", onConfirmar, onCancelar }) {
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function confirmar() {
    setError(null);
    setEnviando(true);
    try {
      await onConfirmar();
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={titulo} onCerrar={onCancelar}>
      <p>{mensaje}</p>
      <MensajeError error={error} />
      <div className="acciones acciones--derecha">
        <button type="button" className="boton boton--secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
        <button type="button" className="boton boton--peligro" onClick={confirmar} disabled={enviando}>
          {enviando ? "Eliminando…" : textoBoton}
        </button>
      </div>
    </Modal>
  );
}