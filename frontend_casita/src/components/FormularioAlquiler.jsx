import { useEffect, useState } from "react";
import { listarInquilinos, crearInquilino } from "../api/inquilinos.js";
import { disponibilidad } from "../api/alquileres.js";
import MensajeError from "./MensajeError.jsx";
import { dinero, formatoCorto, noches } from "../utils/fechas.js";

const HORA_INGRESO = "12:00";
const HORA_EGRESO = "10:00";

const nombreCompleto = (i) => `${i.apellido}, ${i.nombre}`;

export default function FormularioAlquiler({
  propiedades,
  propiedadInicial,
  fechaInicial,
  inicial,
  textoBoton,
  onGuardar,
  onCancelar,
}) {
  // ---- Estado ----
  const [propiedadId, setPropiedadId] = useState(String(inicial?.propiedad_id ?? propiedadInicial ?? ""));

  const [inquilinos, setInquilinos] = useState([]);
  const [modo, setModo] = useState("existente"); // "existente" | "nuevo"
  const [filtro, setFiltro] = useState("");
  const [inquilinoId, setInquilinoId] = useState(String(inicial?.inquilino_id ?? ""));
  const [nuevo, setNuevo] = useState({ nombre: "", apellido: "", telefono: "" });

  const [cantidad, setCantidad] = useState(String(inicial?.cantidad_personas ?? ""));
  const [ingresoFecha, setIngresoFecha] = useState(inicial?.fecha_ingreso.slice(0, 10) ?? fechaInicial ?? "");
  const [ingresoHora, setIngresoHora] = useState(inicial?.fecha_ingreso.slice(11, 16) ?? HORA_INGRESO);
  const [egresoFecha, setEgresoFecha] = useState(inicial?.fecha_egreso.slice(0, 10) ?? "");
  const [egresoHora, setEgresoHora] = useState(inicial?.fecha_egreso.slice(11, 16) ?? HORA_EGRESO);
  const [precio, setPrecio] = useState(String(inicial?.precio_total ?? ""));
  const [sena, setSena] = useState(String(inicial?.sena ?? 0));
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");

  const [aviso, setAviso] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null); // resultado de la verificación de disponibilidad

  // ---- Carga de inquilinos ----
  useEffect(() => {
    let activo = true;
    listarInquilinos()
      .then((lista) => {
        if (!activo) return;
        setInquilinos(lista);
        if (lista.length === 0) setModo("nuevo");
      })
      .catch((err) => activo && setError(err));
    return () => {
      activo = false;
    };
  }, []);

  // ---- Disponibilidad en vivo ----
  const ingreso = ingresoFecha ? `${ingresoFecha}T${ingresoHora || HORA_INGRESO}` : "";
  const egreso = egresoFecha ? `${egresoFecha}T${egresoHora || HORA_EGRESO}` : "";
  const fechasInvertidas = Boolean(ingreso && egreso && egreso <= ingreso);
  const fechasOk = Boolean(ingreso && egreso && propiedadId && !fechasInvertidas);
  const clave = `${propiedadId}|${ingreso}|${egreso}`;
  const excluirId = inicial?.id;

  useEffect(() => {
    if (!fechasOk) return;
    let activo = true;
    const temporizador = setTimeout(async () => {
      try {
        const r = await disponibilidad({
          propiedad_id: propiedadId,
          fecha_ingreso: ingreso,
          fecha_egreso: egreso,
          excluir_id: excluirId,
        });
        if (activo) setResultado({ clave, disponible: r.disponible, conflictos: r.conflictos });
      } catch {
        if (activo) setResultado({ clave, errorVerificacion: true });
      }
    }, 300);
    return () => {
      activo = false;
      clearTimeout(temporizador);
    };
  }, [fechasOk, propiedadId, ingreso, egreso, clave, excluirId]);

  const disp = !fechasOk ? null : resultado?.clave === clave ? resultado : { cargando: true };

  // ---- Datos derivados ----
  const propiedad = propiedades.find((p) => String(p.id) === propiedadId);
  const capacidad = propiedad?.capacidad ?? 100;
  const saldo = (Number(precio) || 0) - (Number(sena) || 0);

  const texto = filtro.trim().toLowerCase();
  const opciones = inquilinos.filter(
    (i) =>
      String(i.id) === inquilinoId ||
      `${i.apellido} ${i.nombre} ${i.telefonos.join(" ")}`.toLowerCase().includes(texto)
  );

  // ---- Envío ----
  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setAviso("");
    setEnviando(true);

    let creado = null;
    try {
      let idInquilino = Number(inquilinoId);

      if (modo === "nuevo") {
        creado = await crearInquilino({
          nombre: nuevo.nombre.trim(),
          apellido: nuevo.apellido.trim(),
          telefonos: [nuevo.telefono.trim()],
        });
        idInquilino = creado.id;
      }

      await onGuardar({
        propiedad_id: Number(propiedadId),
        inquilino_id: idInquilino,
        cantidad_personas: Number(cantidad),
        descripcion: descripcion.trim(),
        precio_total: Number(precio),
        sena: Number(sena) || 0,
        fecha_ingreso: ingreso,
        fecha_egreso: egreso,
      });
    } catch (err) {
      if (creado) {
        // El inquilino ya existe: se pasa a "existente" para no duplicarlo al reintentar
        setInquilinos((lista) => [...lista, creado]);
        setInquilinoId(String(creado.id));
        setFiltro("");
        setModo("existente");
        setAviso(
          `Se creó el inquilino ${nombreCompleto(creado)}, pero no se pudo guardar el alquiler. Corregí los datos y volvé a intentar.`
        );
      }
      setError(err);
      setEnviando(false);
    }
  }

  const cambiarNuevo = (campo) => (e) => setNuevo((n) => ({ ...n, [campo]: e.target.value }));

  return (
    <form className="formulario" onSubmit={enviar}>
      <label className="campo">
        Propiedad
        <select value={propiedadId} onChange={(e) => setPropiedadId(e.target.value)} required>
          <option value="" disabled>
            Elegí una propiedad
          </option>
          {propiedades.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre} (hasta {p.capacidad} personas)
            </option>
          ))}
        </select>
      </label>

      {/* ---- Inquilino ---- */}
      <fieldset className="grupo">
        <legend>Inquilino</legend>

        <div className="segmentado" role="group" aria-label="Tipo de inquilino">
          <button
            type="button"
            className={modo === "existente" ? "activo" : ""}
            onClick={() => setModo("existente")}
            disabled={inquilinos.length === 0}
          >
            Ya registrado
          </button>
          <button
            type="button"
            className={modo === "nuevo" ? "activo" : ""}
            onClick={() => setModo("nuevo")}
          >
            Nuevo
          </button>
        </div>

        {modo === "existente" ? (
          <>
            <input
              type="search"
              className="buscador"
              placeholder="Filtrar por nombre, apellido o teléfono"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              aria-label="Filtrar inquilinos"
            />
            <select
              value={inquilinoId}
              onChange={(e) => setInquilinoId(e.target.value)}
              aria-label="Inquilino"
              required
            >
              <option value="" disabled>
                {opciones.length ? "Elegí un inquilino" : "Sin resultados"}
              </option>
              {opciones.map((i) => (
                <option key={i.id} value={i.id}>
                  {nombreCompleto(i)} — {i.telefonos[0]}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <div className="formulario__fila">
              <label className="campo">
                Nombre
                <input type="text" value={nuevo.nombre} onChange={cambiarNuevo("nombre")} required />
              </label>
              <label className="campo">
                Apellido
                <input type="text" value={nuevo.apellido} onChange={cambiarNuevo("apellido")} required />
              </label>
            </div>
            <label className="campo">
              Teléfono
              <input type="tel" value={nuevo.telefono} onChange={cambiarNuevo("telefono")} required />
            </label>
            <p className="ayuda">
              Se guarda con calificación "Buena". Más teléfonos o notas se cargan después desde Inquilinos.
            </p>
          </>
        )}
      </fieldset>

      {/* ---- Estadía ---- */}
      <fieldset className="grupo">
        <legend>Estadía</legend>

        <label className="campo">
          Cantidad de personas {propiedad && `(máximo ${capacidad})`}
          <input
            type="number"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            min={1}
            max={capacidad}
            required
          />
        </label>

        <div className="formulario__fila">
          <div className="campo">
            <span>Ingreso</span>
            <div className="fecha-hora">
              <input
                type="date"
                value={ingresoFecha}
                onChange={(e) => setIngresoFecha(e.target.value)}
                aria-label="Fecha de ingreso"
                required
              />
              <input
                type="time"
                value={ingresoHora}
                onChange={(e) => setIngresoHora(e.target.value)}
                aria-label="Hora de ingreso"
                required
              />
            </div>
          </div>

          <div className="campo">
            <span>Egreso</span>
            <div className="fecha-hora">
              <input
                type="date"
                value={egresoFecha}
                onChange={(e) => setEgresoFecha(e.target.value)}
                min={ingresoFecha || undefined}
                aria-label="Fecha de egreso"
                required
              />
              <input
                type="time"
                value={egresoHora}
                onChange={(e) => setEgresoHora(e.target.value)}
                aria-label="Hora de egreso"
                required
              />
            </div>
          </div>
        </div>

        {fechasInvertidas && (
          <p className="disp disp--no">La salida tiene que ser posterior al ingreso.</p>
        )}
        {fechasOk && (
          <p className="ayuda">
            Duración: {noches(ingresoFecha, egresoFecha)}{" "}
            {noches(ingresoFecha, egresoFecha) === 1 ? "noche" : "noches"}
          </p>
        )}

        {disp?.cargando && <p className="disp disp--info">Verificando disponibilidad…</p>}
        {disp?.errorVerificacion && (
          <p className="disp disp--info">No se pudo verificar la disponibilidad.</p>
        )}
        {disp?.disponible === true && (
          <p className="disp disp--ok">✓ La propiedad está disponible en esas fechas.</p>
        )}
        {disp?.disponible === false && (
          <div className="disp disp--no">
            <p>✗ No disponible. Se superpone con:</p>
            <ul>
              {disp.conflictos.map((c) => (
                <li key={c.id}>
                  {c.inquilino_apellido}, {c.inquilino_nombre}: {formatoCorto(c.fecha_ingreso)} →{" "}
                  {formatoCorto(c.fecha_egreso)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </fieldset>

      {/* ---- Importes ---- */}
      <fieldset className="grupo">
        <legend>Importes</legend>
        <div className="formulario__fila">
          <label className="campo">
            Precio total
            <input
              type="number"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              min={0}
              step="0.01"
              required
            />
          </label>
          <label className="campo">
            Seña
            <input
              type="number"
              value={sena}
              onChange={(e) => setSena(e.target.value)}
              min={0}
              max={precio || undefined}
              step="0.01"
            />
          </label>
        </div>
        <p className={`saldo-resumen ${saldo > 0 ? "saldo-resumen--pendiente" : ""}`}>
          Saldo a cobrar: <strong>{dinero(saldo)}</strong>
        </p>
      </fieldset>

      <label className="campo">
        Descripción (opcional)
        <textarea
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={1000}
          rows={3}
        />
      </label>

      {aviso && <p className="disp disp--info">{aviso}</p>}
      <MensajeError error={error} />

      <div className="acciones acciones--derecha">
        <button type="button" className="boton boton--secundario" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando || disp?.disponible === false}>
          {enviando ? "Guardando…" : textoBoton}
        </button>
      </div>
    </form>
  );
}