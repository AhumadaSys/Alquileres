import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { ADMIN_USER, ADMIN_PASSWORD_HASH } from "./config.js";

const dbPath = process.env.DB_PATH ?? "./data/alquileres.db";
mkdirSync(dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS inquilinos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre       TEXT NOT NULL,
    apellido     TEXT NOT NULL,
    nota         TEXT,
    calificacion TEXT NOT NULL
                 CHECK (calificacion IN ('Mala', 'Buena', 'Excelente', 'Revisión'))
  );

  CREATE TABLE IF NOT EXISTS inquilino_telefonos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    inquilino_id INTEGER NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    telefono     TEXT NOT NULL,
    UNIQUE (inquilino_id, telefono)
  );
`);

// Migración: la cantidad de personas pasó a vivir en cada alquiler
const columnasInquilinos = db.prepare("PRAGMA table_info(inquilinos)").all();
if (columnasInquilinos.some((c) => c.name === "cantidad_personas")) {
  db.exec("ALTER TABLE inquilinos DROP COLUMN cantidad_personas");
}

db.exec(`
  CREATE TABLE IF NOT EXISTS propiedades (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre      TEXT NOT NULL UNIQUE COLLATE NOCASE,
    capacidad   INTEGER NOT NULL CHECK (capacidad >= 1),
    descripcion TEXT NOT NULL
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS alquileres (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    propiedad_id      INTEGER NOT NULL REFERENCES propiedades(id) ON DELETE RESTRICT,
    inquilino_id      INTEGER NOT NULL REFERENCES inquilinos(id) ON DELETE RESTRICT,
    cantidad_personas INTEGER NOT NULL CHECK (cantidad_personas >= 1),
    descripcion       TEXT,
    precio_total      REAL NOT NULL CHECK (precio_total >= 0),
    sena              REAL NOT NULL DEFAULT 0 CHECK (sena >= 0),
    fecha_ingreso     TEXT NOT NULL,
    fecha_egreso      TEXT NOT NULL,
    CHECK (fecha_egreso > fecha_ingreso),
    CHECK (sena <= precio_total)
  );

  CREATE INDEX IF NOT EXISTS idx_alquileres_propiedad_fechas
    ON alquileres (propiedad_id, fecha_ingreso, fecha_egreso);
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS administrador (
    id            INTEGER PRIMARY KEY CHECK (id = 1),
    usuario       TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    version       INTEGER NOT NULL DEFAULT 1
  );
`);

// Usuario inicial: se toma del .env solo si la tabla está vacía
if (!db.prepare("SELECT 1 FROM administrador").get()) {
  if (!ADMIN_USER || !ADMIN_PASSWORD_HASH) {
    throw new Error("Faltan ADMIN_USER y ADMIN_PASSWORD_HASH en el .env para crear el usuario inicial");
  }
  db.prepare("INSERT INTO administrador (id, usuario, password_hash) VALUES (1, ?, ?)").run(
    ADMIN_USER,
    ADMIN_PASSWORD_HASH
  );
}


export default db;