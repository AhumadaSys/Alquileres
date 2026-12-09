import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const dbPath = process.env.DB_PATH ?? "./data/alquileres.db";
mkdirSync(dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS inquilinos (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre            TEXT NOT NULL,
    apellido          TEXT NOT NULL,
    nota              TEXT,
    calificacion      TEXT NOT NULL
                      CHECK (calificacion IN ('Mala', 'Buena', 'Excelente', 'Revisión')),
    cantidad_personas INTEGER NOT NULL CHECK (cantidad_personas >= 1)
  );

  CREATE TABLE IF NOT EXISTS inquilino_telefonos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    inquilino_id INTEGER NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    telefono     TEXT NOT NULL,
    UNIQUE (inquilino_id, telefono)
  );
`);

export default db;