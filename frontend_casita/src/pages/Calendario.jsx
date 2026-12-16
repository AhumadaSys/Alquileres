import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listarPropiedades } from "../api/propiedades.js";
import {
  listarAlquileres,
  crearAlquiler,
  modificarAlquiler,
  eliminarAlquiler,
} from "../api/alquileres.js";
import CalendarioMes from "../components/CalendarioMes.jsx";
import FormularioAlquiler from "../components/FormularioAlquiler.jsx";
import Modal from "../components/Modal.jsx";
import ModalConfirmar from "../components/ModalConfirmar.jsx";
import { colorAlquiler } from "../utils/colores.js";
import { diasDeGrilla, dinero, formatoCorto, tituloMes } from "../utils/fechas.js";

export default function Calendario() {
  const hoy = new Date();
  const [propiedades, setPropiedades] = useState(null); // null mientras carga
  const [propiedadId, setPropiedadId] = useState(null);
  const [cursor, setCursor] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  const [alquileres, setAlquileres] = useState([]);
  const [recarga, setRecarga] = useState(0);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // null | { tipo: "crear" | "editar" | "eliminar", ... }

  // Propiedades (una sola vez)
  useEffect(() => {
    listarPropiedades()
      .then((lista) => {
        setPropiedades(lista);
        setPropiedadId(lista[0]?.id ?? null);
      })
      .catch((err) => {
        setError(err.message);
        setPropiedades([]);
      });
  }, []);

  // Alquileres de la propiedad elegida, para el rango visible del calendario
  const dias = useMemo(() => diasDeGrilla(cursor.anio, cursor.mes), [cursor]);

  useEffect(() => {
    if (propiedadId === null) return;
    let activo = true;
    listarAlquileres({
      propiedad_id: propiedadId,
      desde: dias[0].iso,
      hasta: dias[dias.length - 1].iso,
    })
      .then((datos) => {
        if (!activo) return;
        setAlquileres(datos);
        setError("");
      })
      .catch((err) => activo && setError(err.message));
    return () => {
      activo = false;
    };
  }, [propiedadId, dias, recarga]);

  const recargar = () => setRecarga((n) => n + 1);
  const cerrarModal = () => setModal(null);

  function elegirPropiedad(id) {
    if (id === propiedadId) return;
    setAlquileres([]);
    setPropiedadId(id);
  }

  function moverMes(delta) {
    setCursor(({ anio, mes }) => {
      const d = new Date(anio, mes + delta, 1);
      return { anio: d.getFullYear(), mes: d.getMonth() };
    });
  }

  function irAHoy() {
    setCursor({ anio: hoy.getFullYear(), mes: hoy.getMonth() });
  }

  // Después de guardar: muestra la propiedad y el mes del alquiler
  function mostrar(datos) {
    const [anio, mes] = datos.fecha_ingreso.split("-").map(Number);
    if (datos.propiedad_id !== propiedadId) {
      setAlquileres([]);
      setPropiedadId(datos.propiedad_id);
    }
    setCursor({ anio, mes: mes - 1 });
  }

  function alClickDia(iso, { pm }) {
    setModal(pm ? { tipo: "editar", alquiler: pm } : { tipo: "crear", fecha: iso });
  }

  async function guardarNuevo(datos) {
    await crearAlquiler(datos);
    cerrarModal();
    mostrar(datos);
    recargar();
  }

  async function guardarCambios(datos) {
    const original = modal.alquiler;
    // Solo se envían los campos que cambiaron (el backend usa PATCH)
    const cambios = {};
    for (const [campo, valor] of Object.entries(datos)) {
      const anterior = campo === "descripcion" ? (original.descripcion ?? "") : original[campo];
      if (valor !== anterior) cambios[campo] = valor;
    }
    if (Object.keys(cambios).length > 0) {
      await modificarAlquiler(original.id, cambios);
    }
    cerrarModal();
    mostrar(datos);
    recargar();
  }

  async function confirmarEliminar() {
    await eliminarAlquiler(modal.alquiler.id);
    cerrarModal();
    recargar();
  }

  // ---- Estados de carga ----
  if (propiedades === null) return <p className="estado-carga">Cargando…</p>;

  if (propiedades.length === 0) {
    return (
      <section>
        <h1>Calendario</h1>
        {error && <p className="mensaje-error">{error}</p>}
        <p className="vacio">
          Primero tenés que cargar al menos una propiedad. <Link to="/propiedades">Ir a Propiedades</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="pagina__cabecera">
        <h1>Calendario</h1>
        <button className="boton" onClick={() => setModal({ tipo: "crear" })}>
          + Nuevo alquiler
        </button>
      </div>

      <div className="pestanas" role="tablist" aria-label="Propiedades">
        {propiedades.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === propiedadId}
            className={p.id === propiedadId ? "pestana pestana--activa" : "pestana"}
            onClick={() => elegirPropiedad(p.id)}
          >
            {p.nombre}
          </button>
        ))}
      </div>

      <div className="tarjeta">
        <div className="calendario__cabecera">
          <button className="boton boton--secundario boton--chico" onClick={() => moverMes(-1)} aria-label="Mes anterior">
            ‹
          </button>
          <h2>{tituloMes(cursor.anio, cursor.mes)}</h2>
          <button className="boton boton--secundario boton--chico" onClick={() => moverMes(1)} aria-label="Mes siguiente">
            ›
          </button>
          <button className="boton boton--secundario boton--chico" onClick={irAHoy}>
            Hoy
          </button>
        </div>

        {error && <p className="mensaje-error">{error}</p>}

        <CalendarioMes
          anio={cursor.anio}
          mes={cursor.mes}
          alquileres={alquileres}
          onDia={alClickDia}
        />
      </div>

      <h2 className="subtitulo">Alquileres en el calendario</h2>
      {alquileres.length === 0 ? (
        <p className="vacio">No hay alquileres en este período.</p>
      ) : (
        <ul className="lista-alquileres">
          {alquileres.map((a) => (
            <li key={a.id} className="tarjeta alquiler-item">
              <span className="alquiler-item__color" style={{ background: colorAlquiler(a.id) }} />
              <div className="alquiler-item__datos">
                <strong>
                  {a.inquilino_apellido}, {a.inquilino_nombre}
                </strong>
                <span>
                  {formatoCorto(a.fecha_ingreso)} → {formatoCorto(a.fecha_egreso)} · {a.cantidad_personas}{" "}
                  {a.cantidad_personas === 1 ? "persona" : "personas"}
                </span>
                <span>
                  Total {dinero(a.precio_total)} · Seña {dinero(a.sena)} ·{" "}
                  <b className={a.saldo > 0 ? "saldo saldo--pendiente" : "saldo"}>
                    Saldo {dinero(a.saldo)}
                  </b>
                </span>
                {a.descripcion && <span className="alquiler-item__desc">{a.descripcion}</span>}
              </div>
              <div className="acciones">
                <button
                  className="boton boton--secundario boton--chico"
                  onClick={() => setModal({ tipo: "editar", alquiler: a })}
                >
                  Editar
                </button>
                <button
                  className="boton boton--peligro-suave boton--chico"
                  onClick={() => setModal({ tipo: "eliminar", alquiler: a })}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {modal?.tipo === "crear" && (
        <Modal titulo="Nuevo alquiler" onCerrar={cerrarModal} ancho>
          <FormularioAlquiler
            propiedades={propiedades}
            propiedadInicial={propiedadId}
            fechaInicial={modal.fecha}
            textoBoton="Registrar alquiler"
            onGuardar={guardarNuevo}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal?.tipo === "editar" && (
        <Modal titulo="Editar alquiler" onCerrar={cerrarModal} ancho>
          <FormularioAlquiler
            propiedades={propiedades}
            inicial={modal.alquiler}
            textoBoton="Guardar cambios"
            onGuardar={guardarCambios}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal?.tipo === "eliminar" && (
        <ModalConfirmar
          titulo="Eliminar alquiler"
          mensaje={`¿Seguro que querés eliminar el alquiler de ${modal.alquiler.inquilino_nombre} ${modal.alquiler.inquilino_apellido} (${formatoCorto(modal.alquiler.fecha_ingreso)} → ${formatoCorto(modal.alquiler.fecha_egreso)})? Esta acción no se puede deshacer.`}
          onConfirmar={confirmarEliminar}
          onCancelar={cerrarModal}
        />
      )}
    </section>
  );
}