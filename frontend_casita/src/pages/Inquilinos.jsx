import { useEffect, useState } from "react";
import {
  listarInquilinos,
  crearInquilino,
  modificarInquilino,
  eliminarInquilino,
} from "../api/inquilinos.js";
import Modal from "../components/Modal.jsx";
import ModalConfirmar from "../components/ModalConfirmar.jsx";
import FormularioInquilino from "../components/FormularioInquilino.jsx";
import { claseCalificacion } from "../utils/calificaciones.js";

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default function Inquilinos() {
  const [busqueda, setBusqueda] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [estado, setEstado] = useState({ cargando: true, error: "", datos: [] });
  const [modal, setModal] = useState(null); // null | { tipo: "crear" | "editar" | "eliminar", inquilino? }

  // Carga el listado; la búsqueda espera 300 ms desde la última tecla
  useEffect(() => {
    let activo = true;
    const temporizador = setTimeout(
      async () => {
        try {
          const datos = await listarInquilinos(busqueda.trim());
          if (activo) setEstado({ cargando: false, error: "", datos });
        } catch (err) {
          if (activo) setEstado((e) => ({ ...e, cargando: false, error: err.message }));
        }
      },
      busqueda ? 300 : 0
    );
    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, [busqueda, recarga]);

  const recargar = () => setRecarga((n) => n + 1);
  const cerrarModal = () => setModal(null);

  async function guardarNuevo(datos) {
    await crearInquilino(datos);
    cerrarModal();
    recargar();
  }

  async function guardarCambios(datos) {
    const original = modal.inquilino;
    // Solo se envían los campos que cambiaron (el backend usa PATCH)
    const cambios = {};
    for (const [campo, valor] of Object.entries(datos)) {
      const anterior = campo === "nota" ? (original.nota ?? "") : original[campo];
      if (!igual(valor, anterior)) cambios[campo] = valor;
    }
    if (Object.keys(cambios).length > 0) {
      await modificarInquilino(original.id, cambios);
    }
    cerrarModal();
    recargar();
  }

  async function confirmarEliminar() {
    await eliminarInquilino(modal.inquilino.id);
    cerrarModal();
    recargar();
  }

  return (
    <section>
      <div className="pagina__cabecera">
        <h1>Inquilinos</h1>
        <button className="boton" onClick={() => setModal({ tipo: "crear" })}>
          + Nuevo inquilino
        </button>
      </div>

      <div className="barra-filtros">
        <input
          type="search"
          className="buscador"
          placeholder="Buscar por nombre, apellido o teléfono"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {estado.cargando && <p className="estado-carga">Cargando…</p>}
      {estado.error && <p className="mensaje-error">{estado.error}</p>}

      {!estado.cargando && !estado.error && estado.datos.length === 0 && (
        <p className="vacio">
          {busqueda.trim()
            ? `No se encontraron inquilinos para "${busqueda.trim()}".`
            : "Todavía no cargaste ningún inquilino."}
        </p>
      )}

      {estado.datos.length > 0 && (
        <div className="tarjeta tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Inquilino</th>
                <th>Teléfonos</th>
                <th>Personas</th>
                <th>Calificación</th>
                <th>Nota</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {estado.datos.map((i) => (
                <tr key={i.id}>
                  <td>
                    <strong>
                      {i.apellido}, {i.nombre}
                    </strong>
                  </td>
                  <td>
                    {i.telefonos.map((t) => (
                      <div key={t}>{t}</div>
                    ))}
                  </td>
                  <td>{i.cantidad_personas}</td>
                  <td>
                    <span className={claseCalificacion(i.calificacion)}>{i.calificacion}</span>
                  </td>
                  <td className="tabla__nota">{i.nota}</td>
                  <td className="tabla__acciones">
                    <button
                      className="boton boton--secundario boton--chico"
                      onClick={() => setModal({ tipo: "editar", inquilino: i })}
                    >
                      Editar
                    </button>
                    <button
                      className="boton boton--peligro-suave boton--chico"
                      onClick={() => setModal({ tipo: "eliminar", inquilino: i })}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal?.tipo === "crear" && (
        <Modal titulo="Nuevo inquilino" onCerrar={cerrarModal}>
          <FormularioInquilino textoBoton="Crear" onGuardar={guardarNuevo} onCancelar={cerrarModal} />
        </Modal>
      )}

      {modal?.tipo === "editar" && (
        <Modal titulo="Editar inquilino" onCerrar={cerrarModal}>
          <FormularioInquilino
            inicial={modal.inquilino}
            textoBoton="Guardar cambios"
            onGuardar={guardarCambios}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal?.tipo === "eliminar" && (
        <ModalConfirmar
          titulo="Eliminar inquilino"
          mensaje={`¿Seguro que querés eliminar a "${modal.inquilino.nombre} ${modal.inquilino.apellido}"? Esta acción no se puede deshacer.`}
          onConfirmar={confirmarEliminar}
          onCancelar={cerrarModal}
        />
      )}
    </section>
  );
}