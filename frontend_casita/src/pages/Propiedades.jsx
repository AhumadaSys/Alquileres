import { useCallback, useEffect, useState } from "react";
import {
  listarPropiedades,
  crearPropiedad,
  modificarPropiedad,
  eliminarPropiedad,
} from "../api/propiedades.js";
import Modal from "../components/Modal.jsx";
import ModalConfirmar from "../components/ModalConfirmar.jsx";
import FormularioPropiedad from "../components/FormularioPropiedad.jsx";

export default function Propiedades() {
  const [estado, setEstado] = useState({ cargando: true, error: "", datos: [] });
  const [modal, setModal] = useState(null); // null | { tipo: "crear" | "editar" | "eliminar", propiedad? }

  const cargar = useCallback(async () => {
    try {
      const datos = await listarPropiedades();
      setEstado({ cargando: false, error: "", datos });
    } catch (err) {
      setEstado((e) => ({ ...e, cargando: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cerrarModal = () => setModal(null);

  async function guardarNueva(datos) {
    await crearPropiedad(datos);
    cerrarModal();
    await cargar();
  }

  async function guardarCambios(datos) {
    const original = modal.propiedad;
    // Solo se envían los campos que cambiaron (el backend usa PATCH)
    const cambios = Object.fromEntries(
      Object.entries(datos).filter(([campo, valor]) => valor !== original[campo])
    );
    if (Object.keys(cambios).length > 0) {
      await modificarPropiedad(original.id, cambios);
    }
    cerrarModal();
    await cargar();
  }

  async function confirmarEliminar() {
    await eliminarPropiedad(modal.propiedad.id);
    cerrarModal();
    await cargar();
  }

  return (
    <section>
      <div className="pagina__cabecera">
        <h1>Propiedades</h1>
        <button className="boton" onClick={() => setModal({ tipo: "crear" })}>
          + Nueva propiedad
        </button>
      </div>

      {estado.cargando && <p className="estado-carga">Cargando…</p>}
      {estado.error && <p className="mensaje-error">{estado.error}</p>}

      {!estado.cargando && !estado.error && estado.datos.length === 0 && (
        <p className="vacio">Todavía no cargaste ninguna propiedad.</p>
      )}

      <div className="grilla">
        {estado.datos.map((p) => (
          <article key={p.id} className="tarjeta propiedad">
            <h2>{p.nombre}</h2>
            <p className="propiedad__capacidad">
              Capacidad: {p.capacidad} {p.capacidad === 1 ? "persona" : "personas"}
            </p>
            <p className="propiedad__descripcion">{p.descripcion}</p>
            <div className="acciones">
              <button
                className="boton boton--secundario"
                onClick={() => setModal({ tipo: "editar", propiedad: p })}
              >
                Editar
              </button>
              <button
                className="boton boton--peligro-suave"
                onClick={() => setModal({ tipo: "eliminar", propiedad: p })}
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>

      {modal?.tipo === "crear" && (
        <Modal titulo="Nueva propiedad" onCerrar={cerrarModal}>
          <FormularioPropiedad
            textoBoton="Crear"
            onGuardar={guardarNueva}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal?.tipo === "editar" && (
        <Modal titulo="Editar propiedad" onCerrar={cerrarModal}>
          <FormularioPropiedad
            inicial={modal.propiedad}
            textoBoton="Guardar cambios"
            onGuardar={guardarCambios}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal?.tipo === "eliminar" && (
        <ModalConfirmar
          titulo="Eliminar propiedad"
          mensaje={`¿Seguro que querés eliminar "${modal.propiedad.nombre}"? Esta acción no se puede deshacer.`}
          onConfirmar={confirmarEliminar}
          onCancelar={cerrarModal}
        />
      )}
    </section>
  );
}