const express = require("express");
const { resolve } = require("node:path");
const { existsSync } = require("node:fs");
const { validarEvento, validarParticipante } = require("./validaciones");

function crearAplicacion(base) {
  const aplicacion = express();
  aplicacion.disable("x-powered-by");
  aplicacion.use(express.json({ limit: "32kb" }));
  const seleccionEventos =
    "SELECT eventos.*, COUNT(inscripciones.id) AS inscritos FROM eventos LEFT JOIN inscripciones ON eventos.id = inscripciones.evento_id";
  const obtenerEvento = (id) =>
    base.consultar(
      `${seleccionEventos} WHERE eventos.id = ? GROUP BY eventos.id`,
      [id],
    )[0];

  function validarId(peticion, respuesta, siguiente) {
    if (
      !/^[1-9]\d*$/.test(peticion.params.id) ||
      !Number.isSafeInteger(Number(peticion.params.id))
    )
      return respuesta
        .status(400)
        .json({ mensaje: "El identificador no es válido." });
    siguiente();
  }

  function recibir(validar, datos, respuesta) {
    const resultado = validar(datos || {});
    if (Object.keys(resultado.errores).length) {
      respuesta.status(400).json({
        mensaje: "Revisa los campos indicados.",
        errores: resultado.errores,
      });
      return null;
    }
    return resultado.valor;
  }

  aplicacion.get("/api/eventos", (peticion, respuesta) => {
    const busqueda =
      typeof peticion.query.busqueda === "string"
        ? peticion.query.busqueda.trim().toLocaleLowerCase("es-PE")
        : "";
    const eventos = base.consultar(
      `${seleccionEventos} GROUP BY eventos.id ORDER BY fecha, hora, eventos.id`,
    );
    respuesta.json(
      eventos.filter((evento) =>
        [evento.titulo, evento.descripcion, evento.tipo, evento.lugar].some(
          (valor) => valor.toLocaleLowerCase("es-PE").includes(busqueda),
        ),
      ),
    );
  });

  aplicacion.post("/api/eventos", (peticion, respuesta) => {
    const evento = recibir(validarEvento, peticion.body, respuesta);
    if (!evento) return;
    const id = base.transaccion(() => {
      base.ejecutar(
        "INSERT INTO eventos (titulo, descripcion, tipo, fecha, hora, lugar, capacidad) VALUES (?, ?, ?, ?, ?, ?, ?)",
        Object.values(evento),
      );
      return base.consultar("SELECT last_insert_rowid() AS id")[0].id;
    });
    respuesta.status(201).json(obtenerEvento(id));
  });

  aplicacion.get("/api/eventos/:id", validarId, (peticion, respuesta) => {
    const evento = obtenerEvento(peticion.params.id);
    if (!evento)
      return respuesta.status(404).json({ mensaje: "El evento no existe." });
    respuesta.json(evento);
  });

  aplicacion.put("/api/eventos/:id", validarId, (peticion, respuesta) => {
    const anterior = obtenerEvento(peticion.params.id);
    if (!anterior)
      return respuesta.status(404).json({ mensaje: "El evento no existe." });
    const evento = recibir(validarEvento, peticion.body, respuesta);
    if (!evento) return;
    if (evento.capacidad < anterior.inscritos)
      return respuesta.status(409).json({
        mensaje: "La capacidad no puede ser menor al número de inscritos.",
        errores: {
          capacidad: `Ya hay ${anterior.inscritos} participantes inscritos.`,
        },
      });
    base.transaccion(() =>
      base.ejecutar(
        "UPDATE eventos SET titulo = ?, descripcion = ?, tipo = ?, fecha = ?, hora = ?, lugar = ?, capacidad = ? WHERE id = ?",
        [...Object.values(evento), peticion.params.id],
      ),
    );
    respuesta.json(obtenerEvento(peticion.params.id));
  });

  aplicacion.delete("/api/eventos/:id", validarId, (peticion, respuesta) => {
    if (!obtenerEvento(peticion.params.id))
      return respuesta.status(404).json({ mensaje: "El evento no existe." });
    base.transaccion(() =>
      base.ejecutar("DELETE FROM eventos WHERE id = ?", [peticion.params.id]),
    );
    respuesta.status(204).end();
  });

  aplicacion.get("/api/participantes", (peticion, respuesta) => {
    respuesta.json(
      base.consultar(
        "SELECT * FROM participantes ORDER BY apellidos COLLATE NOCASE, nombres COLLATE NOCASE",
      ),
    );
  });

  aplicacion.post("/api/participantes", (peticion, respuesta) => {
    const participante = recibir(validarParticipante, peticion.body, respuesta);
    if (!participante) return;
    if (
      base.consultar("SELECT id FROM participantes WHERE correo = ?", [
        participante.correo,
      ]).length
    )
      return respuesta.status(409).json({
        mensaje: "Este correo ya está registrado.",
        errores: { correo: "Este correo ya está registrado." },
      });
    const id = base.transaccion(() => {
      base.ejecutar(
        "INSERT INTO participantes (nombres, apellidos, correo, tipo) VALUES (?, ?, ?, ?)",
        Object.values(participante),
      );
      return base.consultar("SELECT last_insert_rowid() AS id")[0].id;
    });
    respuesta
      .status(201)
      .json(
        base.consultar("SELECT * FROM participantes WHERE id = ?", [id])[0],
      );
  });

  aplicacion.get(
    "/api/eventos/:id/participantes",
    validarId,
    (peticion, respuesta) => {
      if (!obtenerEvento(peticion.params.id))
        return respuesta.status(404).json({ mensaje: "El evento no existe." });
      respuesta.json(
        base.consultar(
          "SELECT participantes.* FROM participantes JOIN inscripciones ON participantes.id = inscripciones.participante_id WHERE inscripciones.evento_id = ? ORDER BY participantes.apellidos, participantes.nombres",
          [peticion.params.id],
        ),
      );
    },
  );

  aplicacion.post(
    "/api/eventos/:id/inscripciones",
    validarId,
    (peticion, respuesta) => {
      const evento = obtenerEvento(peticion.params.id);
      if (!evento)
        return respuesta.status(404).json({ mensaje: "El evento no existe." });
      const id = peticion.body?.participante_id;
      if (!Number.isSafeInteger(id) || id < 1)
        return respuesta
          .status(400)
          .json({ mensaje: "Selecciona un participante válido." });
      if (
        !base.consultar("SELECT id FROM participantes WHERE id = ?", [id])
          .length
      )
        return respuesta
          .status(404)
          .json({ mensaje: "El participante no existe." });
      if (
        base.consultar(
          "SELECT id FROM inscripciones WHERE evento_id = ? AND participante_id = ?",
          [evento.id, id],
        ).length
      )
        return respuesta.status(409).json({
          mensaje: "El participante ya está inscrito en este evento.",
        });
      if (evento.inscritos >= evento.capacidad)
        return respuesta
          .status(409)
          .json({ mensaje: "El evento no tiene cupos disponibles." });
      base.transaccion(() =>
        base.ejecutar(
          "INSERT INTO inscripciones (evento_id, participante_id) VALUES (?, ?)",
          [evento.id, id],
        ),
      );
      respuesta.status(201).json({ mensaje: "Inscripción registrada." });
    },
  );

  aplicacion.use("/api", (peticion, respuesta) =>
    respuesta.status(404).json({ mensaje: "La ruta solicitada no existe." }),
  );
  const cliente = resolve(__dirname, "../../cliente/dist");
  if (existsSync(resolve(cliente, "index.html"))) {
    aplicacion.use(express.static(cliente));
    aplicacion.get("/{*ruta}", (peticion, respuesta) =>
      respuesta.sendFile(resolve(cliente, "index.html")),
    );
  }
  aplicacion.use((error, peticion, respuesta, siguiente) => {
    if (respuesta.headersSent) return siguiente(error);
    if (error.type === "entity.parse.failed")
      return respuesta
        .status(400)
        .json({ mensaje: "El cuerpo de la solicitud no es un JSON válido." });
    if (error.type === "entity.too.large")
      return respuesta
        .status(413)
        .json({ mensaje: "La solicitud excede el tamaño permitido." });
    respuesta.status(500).json({
      mensaje: "No se pudo completar la operación. Inténtalo nuevamente.",
    });
  });
  return aplicacion;
}

module.exports = { crearAplicacion };
