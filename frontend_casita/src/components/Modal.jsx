import { useEffect, useRef } from "react";

export default function Modal({ titulo, onCerrar, ancho = false, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal${ancho ? " modal--ancho" : ""}`}
      onClose={onCerrar}
      onClick={(e) => {
        // Clic en el fondo oscuro: cierra
        if (e.target === ref.current) ref.current.close();
      }}
    >
      <div className="modal__contenido">
        <header className="modal__cabecera">
          <h2>{titulo}</h2>
          <button
            type="button"
            className="modal__cerrar"
            aria-label="Cerrar"
            onClick={() => ref.current.close()}
          >
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}