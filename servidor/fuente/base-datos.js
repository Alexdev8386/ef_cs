const iniciarSqlite = require("sql.js");
const {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
} = require("node:fs");
const { dirname } = require("node:path");
const iniciales = require("./datos-iniciales");

async function crearBaseDatos({ archivo, sembrar = true } = {}) {
  const Sqlite = await iniciarSqlite({
    wasmBinary: readFileSync(require.resolve("sql.js/dist/sql-wasm.wasm")),
  });
  let base =
    archivo && existsSync(archivo)
      ? new Sqlite.Database(readFileSync(archivo))
      : new Sqlite.Database();
  base.run(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK (tipo IN ('conferencia', 'taller', 'seminario')),
      fecha TEXT NOT NULL,
      hora TEXT NOT NULL,
      lugar TEXT NOT NULL,
      capacidad INTEGER NOT NULL CHECK (capacidad BETWEEN 1 AND 100000)
    );
    CREATE TABLE IF NOT EXISTS participantes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombres TEXT NOT NULL,
      apellidos TEXT NOT NULL,
      correo TEXT NOT NULL COLLATE NOCASE UNIQUE,
      tipo TEXT NOT NULL CHECK (tipo IN ('estudiante', 'docente'))
    );
    CREATE TABLE IF NOT EXISTS inscripciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      evento_id INTEGER NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
      participante_id INTEGER NOT NULL REFERENCES participantes(id),
      UNIQUE (evento_id, participante_id)
    );
    CREATE TABLE IF NOT EXISTS configuracion (clave TEXT PRIMARY KEY);
    CREATE TRIGGER IF NOT EXISTS limitar_inscripciones BEFORE INSERT ON inscripciones
    WHEN (SELECT COUNT(*) FROM inscripciones WHERE evento_id = NEW.evento_id) >= (SELECT capacidad FROM eventos WHERE id = NEW.evento_id)
    BEGIN SELECT RAISE(ABORT, 'El evento no tiene cupos disponibles.'); END;
    CREATE TRIGGER IF NOT EXISTS limitar_capacidad BEFORE UPDATE OF capacidad ON eventos
    WHEN NEW.capacidad < (SELECT COUNT(*) FROM inscripciones WHERE evento_id = NEW.id)
    BEGIN SELECT RAISE(ABORT, 'La capacidad no puede ser menor al número de inscritos.'); END;
  `);

  function consultar(sql, parametros = []) {
    const consulta = base.prepare(sql);
    try {
      consulta.bind(parametros);
      const filas = [];
      while (consulta.step()) filas.push(consulta.getAsObject());
      return filas;
    } finally {
      consulta.free();
    }
  }

  function persistir() {
    if (!archivo) return;
    mkdirSync(dirname(archivo), { recursive: true });
    writeFileSync(`${archivo}.temporal`, Buffer.from(exportar()));
    renameSync(`${archivo}.temporal`, archivo);
  }

  function exportar() {
    const contenido = base.export();
    base.run("PRAGMA foreign_keys = ON");
    return contenido;
  }

  function transaccion(operacion) {
    const anterior = archivo ? exportar() : null;
    let confirmada = false;
    base.run("BEGIN IMMEDIATE");
    try {
      const resultado = operacion();
      base.run("COMMIT");
      confirmada = true;
      try {
        persistir();
      } catch (error) {
        base.close();
        base = new Sqlite.Database(anterior);
        base.run("PRAGMA foreign_keys = ON");
        throw error;
      }
      return resultado;
    } catch (error) {
      if (!confirmada) base.run("ROLLBACK");
      throw error;
    }
  }

  if (
    sembrar &&
    !consultar(
      "SELECT clave FROM configuracion WHERE clave = 'datos_iniciales'",
    ).length
  ) {
    transaccion(() => {
      for (const evento of iniciales.eventos)
        base.run(
          "INSERT INTO eventos (titulo, descripcion, tipo, fecha, hora, lugar, capacidad) VALUES (?, ?, ?, ?, ?, ?, ?)",
          evento,
        );
      for (const participante of iniciales.participantes)
        base.run(
          "INSERT INTO participantes (nombres, apellidos, correo, tipo) VALUES (?, ?, ?, ?)",
          participante,
        );
      base.run(
        "INSERT INTO inscripciones (evento_id, participante_id) VALUES (1, 1), (1, 2), (2, 2), (3, 3), (4, 4)",
      );
      base.run("INSERT INTO configuracion (clave) VALUES ('datos_iniciales')");
    });
  }

  return {
    consultar,
    ejecutar: (sql, parametros = []) => base.run(sql, parametros),
    transaccion,
    cerrar: () => base.close(),
  };
}

module.exports = { crearBaseDatos };
