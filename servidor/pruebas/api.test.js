const solicitar = require("supertest");
const { mkdtempSync, rmSync, readFileSync, mkdirSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { crearBaseDatos } = require("../fuente/base-datos");
const { crearAplicacion } = require("../fuente/aplicacion");

const evento = {
  titulo: "Investigación en la UNCP",
  descripcion: "Proyectos de investigación del valle del Mantaro.",
  tipo: "seminario",
  fecha: "2027-06-12",
  hora: "10:00",
  lugar: "Huancayo",
  capacidad: 2,
};
const persona = {
  nombres: "Lucía",
  apellidos: "Quispe Rojas",
  correo: "lucia@uncp.edu.pe",
  tipo: "estudiante",
};
let base;
let api;

beforeEach(async () => {
  base = await crearBaseDatos({ sembrar: false });
  api = solicitar(crearAplicacion(base));
});
afterEach(() => base.cerrar());

async function prepararInscripcion(capacidad = 2) {
  const registrado = await api
    .post("/api/eventos")
    .send({ ...evento, capacidad })
    .expect(201);
  const participante = await api
    .post("/api/participantes")
    .send(persona)
    .expect(201);
  return { eventoId: registrado.body.id, participanteId: participante.body.id };
}

describe("Integración de la API y SQLite", () => {
  test("registra, lista, busca, consulta, edita y elimina un evento", async () => {
    const creado = await api.post("/api/eventos").send(evento).expect(201);
    expect(creado.body).toMatchObject({ ...evento, inscritos: 0 });
    expect((await api.get("/api/eventos").expect(200)).body).toHaveLength(1);
    expect(
      (
        await api
          .get("/api/eventos")
          .query({ busqueda: "INVESTIGACIÓN" })
          .expect(200)
      ).body,
    ).toHaveLength(1);
    expect(
      (
        await api
          .get("/api/eventos")
          .query({ busqueda: "Huancayo" })
          .expect(200)
      ).body,
    ).toHaveLength(1);
    expect(
      (
        await api
          .get("/api/eventos")
          .query({ busqueda: "' OR 1=1 --" })
          .expect(200)
      ).body,
    ).toHaveLength(0);
    expect(
      (await api.get(`/api/eventos/${creado.body.id}`).expect(200)).body.titulo,
    ).toBe(evento.titulo);
    const editado = await api
      .put(`/api/eventos/${creado.body.id}`)
      .send({ ...evento, titulo: "Ciencia en el Mantaro" })
      .expect(200);
    expect(editado.body.titulo).toBe("Ciencia en el Mantaro");
    await api.delete(`/api/eventos/${creado.body.id}`).expect(204);
    await api.get(`/api/eventos/${creado.body.id}`).expect(404);
    expect((await api.get("/api/eventos")).body).toEqual([]);
  });
  test("valida eventos incompletos y no altera un evento ante una edición inválida", async () => {
    const fallo = await api.post("/api/eventos").send({}).expect(400);
    expect(fallo.body.errores.titulo).toBeDefined();
    await api
      .post("/api/eventos")
      .send({ ...evento, fecha: "2027-02-30" })
      .expect(400);
    const creado = await api.post("/api/eventos").send(evento).expect(201);
    await api
      .put(`/api/eventos/${creado.body.id}`)
      .send({ ...evento, capacidad: 0 })
      .expect(400);
    expect(
      (await api.get(`/api/eventos/${creado.body.id}`)).body.capacidad,
    ).toBe(2);
  });
  test("registra estudiantes y docentes, y rechaza correos repetidos e inválidos", async () => {
    await api.post("/api/participantes").send(persona).expect(201);
    await api
      .post("/api/participantes")
      .send({ ...persona, correo: " LUCIA@UNCP.EDU.PE " })
      .expect(409);
    await api
      .post("/api/participantes")
      .send({ ...persona, correo: "correo" })
      .expect(400);
    await api.post("/api/participantes").send({}).expect(400);
    await api
      .post("/api/participantes")
      .send({ ...persona, tipo: "docente", correo: "docente@uncp.edu.pe" })
      .expect(201);
    expect((await api.get("/api/participantes").expect(200)).body).toHaveLength(
      2,
    );
  });
  test("inscribe participantes y permite consultar su información", async () => {
    const { eventoId, participanteId } = await prepararInscripcion();
    await api
      .post(`/api/eventos/${eventoId}/inscripciones`)
      .send({ participante_id: participanteId })
      .expect(201);
    expect(
      (await api.get(`/api/eventos/${eventoId}/participantes`).expect(200))
        .body,
    ).toEqual([expect.objectContaining(persona)]);
    expect((await api.get(`/api/eventos/${eventoId}`)).body.inscritos).toBe(1);
    await api
      .post(`/api/eventos/${eventoId}/inscripciones`)
      .send({ participante_id: participanteId })
      .expect(409);
  });
  test("protege el último cupo ante solicitudes simultáneas", async () => {
    const { eventoId, participanteId } = await prepararInscripcion(1);
    const segunda = await api
      .post("/api/participantes")
      .send({ ...persona, correo: "otra@uncp.edu.pe" });
    const resultados = await Promise.all(
      [participanteId, segunda.body.id].map((id) =>
        api
          .post(`/api/eventos/${eventoId}/inscripciones`)
          .send({ participante_id: id }),
      ),
    );
    expect(resultados.map((resultado) => resultado.status).sort()).toEqual([
      201, 409,
    ]);
    expect(
      (await api.get(`/api/eventos/${eventoId}/participantes`)).body,
    ).toHaveLength(1);
  });
  test("rechaza disminuir capacidad por debajo de los inscritos y elimina las inscripciones en cascada", async () => {
    const { eventoId, participanteId } = await prepararInscripcion();
    const segunda = await api
      .post("/api/participantes")
      .send({ ...persona, correo: "otra@uncp.edu.pe" });
    for (const id of [participanteId, segunda.body.id])
      await api
        .post(`/api/eventos/${eventoId}/inscripciones`)
        .send({ participante_id: id })
        .expect(201);
    await api
      .put(`/api/eventos/${eventoId}`)
      .send({ ...evento, capacidad: 1 })
      .expect(409);
    expect(() =>
      base.transaccion(() =>
        base.ejecutar("UPDATE eventos SET capacidad = 1 WHERE id = ?", [
          eventoId,
        ]),
      ),
    ).toThrow("La capacidad");
    expect(() =>
      base.transaccion(() =>
        base.ejecutar(
          "INSERT INTO inscripciones (evento_id, participante_id) VALUES (?, ?)",
          [eventoId, participanteId],
        ),
      ),
    ).toThrow("cupos");
    await api.delete(`/api/eventos/${eventoId}`).expect(204);
    expect(base.consultar("SELECT * FROM inscripciones")).toHaveLength(0);
    expect((await api.get("/api/participantes")).body).toHaveLength(2);
  });
  test("responde con errores claros para identificadores y recursos inexistentes", async () => {
    await api.get("/api/eventos/abc").expect(400);
    await api.get("/api/eventos/0").expect(400);
    await api.get("/api/eventos/999").expect(404);
    await api.get("/api/eventos/999/participantes").expect(404);
    await api.put("/api/eventos/999").send(evento).expect(404);
    await api.delete("/api/eventos/999").expect(404);
    await api
      .post("/api/eventos/999/inscripciones")
      .send({ participante_id: 1 })
      .expect(404);
    await api.get("/api/inexistente").expect(404);
    const { eventoId } = await prepararInscripcion();
    await api
      .post(`/api/eventos/${eventoId}/inscripciones`)
      .send({ participante_id: 999 })
      .expect(404);
    await api
      .post(`/api/eventos/${eventoId}/inscripciones`)
      .send({ participante_id: "1" })
      .expect(400);
    await api
      .post(`/api/eventos/${eventoId}/inscripciones`)
      .send({})
      .expect(400);
    await api
      .post("/api/eventos")
      .set("Content-Type", "application/json")
      .send("{")
      .expect(400);
  });
  test("mantiene los datos después de reabrir el archivo y no vuelve a sembrar eventos eliminados", async () => {
    const carpeta = mkdtempSync(join(tmpdir(), "eventos-prueba-"));
    const archivo = join(carpeta, "eventos.sqlite");
    let persistente;
    try {
      persistente = await crearBaseDatos({ archivo });
      const conexion = solicitar(crearAplicacion(persistente));
      await conexion.delete("/api/eventos/1").expect(204);
      expect(
        persistente.consultar(
          "SELECT * FROM inscripciones WHERE evento_id = 1",
        ),
      ).toHaveLength(0);
      expect(readFileSync(archivo).subarray(0, 15).toString()).toBe(
        "SQLite format 3",
      );
      persistente.cerrar();
      persistente = await crearBaseDatos({ archivo });
      expect(persistente.consultar("SELECT * FROM eventos")).toHaveLength(3);
      expect(persistente.consultar("PRAGMA foreign_keys")[0].foreign_keys).toBe(
        1,
      );
      await solicitar(crearAplicacion(persistente))
        .post("/api/participantes")
        .send(persona)
        .expect(201);
      expect(persistente.consultar("PRAGMA foreign_keys")[0].foreign_keys).toBe(
        1,
      );
    } finally {
      persistente?.cerrar();
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
  test("restaura el estado si falla la escritura del archivo", async () => {
    const carpeta = mkdtempSync(join(tmpdir(), "eventos-escritura-"));
    const archivo = join(carpeta, "eventos.sqlite");
    const persistente = await crearBaseDatos({ archivo, sembrar: false });
    try {
      mkdirSync(archivo);
      await solicitar(crearAplicacion(persistente))
        .post("/api/eventos")
        .send(evento)
        .expect(500);
      expect(persistente.consultar("SELECT * FROM eventos")).toHaveLength(0);
      expect(persistente.consultar("PRAGMA foreign_keys")[0].foreign_keys).toBe(
        1,
      );
    } finally {
      persistente.cerrar();
      rmSync(carpeta, { recursive: true, force: true });
    }
  });
});
