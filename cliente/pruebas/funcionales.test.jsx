import { render, screen, within, waitFor } from "@testing-library/react";
import usuario from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import Aplicacion from "../fuente/Aplicacion";
import { api } from "../fuente/servicios/api";

const { crearBaseDatos } = require("../../servidor/fuente/base-datos");
const { crearAplicacion } = require("../../servidor/fuente/aplicacion");
let base;
let servidor;
let conexion;

beforeEach(async () => {
  base = await crearBaseDatos({ sembrar: false });
  servidor = crearAplicacion(base).listen(0, "127.0.0.1");
  await new Promise((resolver) => servidor.once("listening", resolver));
  conexion = `http://127.0.0.1:${servidor.address().port}/api`;
  api.defaults.baseURL = conexion;
  api.defaults.adapter = axios.getAdapter("http");
  api.defaults.proxy = false;
});

afterEach(async () => {
  jest.restoreAllMocks();
  await new Promise((resolver) => servidor.close(resolver));
  base.cerrar();
});

function abrir(ruta = "/eventos") {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Aplicacion />
    </MemoryRouter>,
  );
}

async function completarEvento() {
  await usuario.type(
    screen.getByLabelText("Título"),
    "Taller de investigación andina",
  );
  await usuario.type(
    screen.getByLabelText("Descripción"),
    "Investigación aplicada en la UNCP.",
  );
  await usuario.selectOptions(
    screen.getByLabelText("Tipo de evento"),
    "taller",
  );
  await usuario.clear(screen.getByLabelText("Capacidad de participantes"));
  await usuario.type(screen.getByLabelText("Capacidad de participantes"), "2");
  await usuario.type(screen.getByLabelText("Fecha"), "2027-06-12");
  await usuario.type(screen.getByLabelText("Hora"), "10:00");
  await usuario.type(
    screen.getByLabelText("Lugar"),
    "Auditorio de la UNCP, Huancayo",
  );
}

async function sembrarEvento(capacidad = 2) {
  const { data: evento } = await api.post("/eventos", {
    titulo: "Seminario de ciencias del Mantaro",
    descripcion: "Investigación en Huancayo.",
    tipo: "seminario",
    fecha: "2027-06-12",
    hora: "10:00",
    lugar: "UNCP",
    capacidad,
  });
  return evento;
}

async function sembrarParticipante() {
  const { data: persona } = await api.post("/participantes", {
    nombres: "Rosa",
    apellidos: "Quispe Huamán",
    correo: "rosa@uncp.edu.pe",
    tipo: "docente",
  });
  return persona;
}

describe("Flujos funcionales con React, Axios, Express y SQLite reales", () => {
  test("registra, busca, edita y elimina un evento desde la interfaz", async () => {
    abrir();
    await screen.findByText("No hay eventos registrados.");
    await usuario.click(screen.getByRole("link", { name: "Nuevo evento" }));
    await completarEvento();
    await usuario.click(
      screen.getByRole("button", { name: "Registrar evento" }),
    );
    await screen.findByRole("heading", {
      name: "Taller de investigación andina",
    });
    expect(screen.getByText("Evento registrado.")).toHaveAttribute(
      "role",
      "status",
    );
    await usuario.click(screen.getByRole("link", { name: "Volver a eventos" }));
    await screen.findByRole("table");
    await usuario.type(
      screen.getByLabelText("Buscar eventos"),
      "sin coincidencias",
    );
    await usuario.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByText("No se encontraron eventos con esa búsqueda.");
    await usuario.click(screen.getByRole("button", { name: "Limpiar" }));
    await screen.findByRole("table");
    await usuario.type(screen.getByLabelText("Buscar eventos"), "andina");
    await usuario.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByText("1 evento para “andina”");
    await usuario.click(
      screen.getByRole("link", {
        name: "Editar Taller de investigación andina",
      }),
    );
    const titulo = await screen.findByLabelText("Título");
    await usuario.clear(titulo);
    await usuario.type(titulo, "Taller de investigación del Mantaro");
    await usuario.click(
      screen.getByRole("button", { name: "Guardar cambios" }),
    );
    await screen.findByRole("heading", {
      name: "Taller de investigación del Mantaro",
    });
    await usuario.click(
      screen.getByRole("button", { name: "Eliminar evento" }),
    );
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.queryByRole("button", { name: "Confirmar eliminación" }),
    ).not.toBeInTheDocument();
    await usuario.click(
      screen.getByRole("button", { name: "Eliminar evento" }),
    );
    await usuario.click(
      screen.getByRole("button", { name: "Confirmar eliminación" }),
    );
    await screen.findByText("No hay eventos registrados.");
    expect((await api.get("/eventos")).data).toEqual([]);
  });

  test("registra un participante, valida su correo y lo inscribe hasta completar el aforo", async () => {
    const evento = await sembrarEvento(1);
    abrir("/participantes");
    await screen.findByText("No hay participantes registrados.");
    await usuario.click(
      screen.getByRole("button", { name: "Registrar participante" }),
    );
    expect(screen.getByLabelText("Nombres")).toBeInvalid();
    await usuario.type(screen.getByLabelText("Nombres"), "Ana Lucía");
    await usuario.type(screen.getByLabelText("Apellidos"), "Quispe Rojas");
    await usuario.type(screen.getByLabelText("Correo"), "incorrecto");
    await usuario.selectOptions(
      screen.getByLabelText("Tipo de participante"),
      "estudiante",
    );
    await usuario.click(
      screen.getByRole("button", { name: "Registrar participante" }),
    );
    expect(screen.getByLabelText("Correo")).toBeInvalid();
    await usuario.clear(screen.getByLabelText("Correo"));
    await usuario.type(screen.getByLabelText("Correo"), "ana@uncp.edu.pe");
    await usuario.click(
      screen.getByRole("button", { name: "Registrar participante" }),
    );
    await screen.findByRole("cell", { name: "Ana Lucía Quispe Rojas" });
    await usuario.click(
      screen.getByRole("link", { name: "Eventos", exact: true }),
    );
    await usuario.click(
      await screen.findByRole("link", { name: evento.titulo }),
    );
    const seleccion = await screen.findByLabelText("Inscribir participante");
    await usuario.selectOptions(seleccion, "1");
    await usuario.click(
      screen.getByRole("button", { name: "Inscribir", exact: true }),
    );
    await screen.findByRole("cell", { name: "Ana Lucía Quispe Rojas" });
    expect(
      await screen.findByText("El evento no tiene cupos disponibles."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Inscribir", exact: true }),
    ).not.toBeInTheDocument();
    expect(
      (await api.get(`/eventos/${evento.id}/participantes`)).data,
    ).toHaveLength(1);
    await expect(
      api.post(`/eventos/${evento.id}/inscripciones`, { participante_id: 1 }),
    ).rejects.toMatchObject({ response: { status: 409 } });
  });

  test("muestra el error del correo duplicado enviado por la API", async () => {
    await sembrarParticipante();
    abrir("/participantes");
    await usuario.type(screen.getByLabelText("Nombres"), "Rosa");
    await usuario.type(screen.getByLabelText("Apellidos"), "Quispe");
    await usuario.type(screen.getByLabelText("Correo"), "ROSA@UNCP.EDU.PE");
    await usuario.selectOptions(
      screen.getByLabelText("Tipo de participante"),
      "docente",
    );
    await usuario.click(
      screen.getByRole("button", { name: "Registrar participante" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este correo ya está registrado.",
    );
    expect(screen.getByLabelText("Correo")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect((await api.get("/participantes")).data).toHaveLength(1);
  });

  test("muestra la validación al reducir capacidad por debajo de los inscritos", async () => {
    const evento = await sembrarEvento();
    const primera = await sembrarParticipante();
    const { data: segunda } = await api.post("/participantes", {
      nombres: "José",
      apellidos: "Mendoza",
      correo: "jose@uncp.edu.pe",
      tipo: "estudiante",
    });
    for (const persona of [primera, segunda])
      await api.post(`/eventos/${evento.id}/inscripciones`, {
        participante_id: persona.id,
      });
    abrir(`/eventos/${evento.id}/editar`);
    const capacidad = await screen.findByLabelText(
      "Capacidad de participantes",
    );
    await usuario.clear(capacidad);
    await usuario.type(capacidad, "1");
    await usuario.click(
      screen.getByRole("button", { name: "Guardar cambios" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La capacidad no puede ser menor al número de inscritos.",
    );
    expect(capacidad).toHaveAccessibleDescription(
      "Ya hay 2 participantes inscritos.",
    );
  });

  test("permite reintentar después de un error de conexión", async () => {
    jest.spyOn(api, "get").mockRejectedValueOnce(new Error("Sin conexión"));
    abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo conectar con el servidor.",
    );
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    await screen.findByText("No hay eventos registrados.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("elimina al inscrito de las opciones y conserva otros participantes disponibles", async () => {
    const evento = await sembrarEvento();
    const persona = await sembrarParticipante();
    await api.post("/participantes", {
      nombres: "Luis",
      apellidos: "Flores",
      correo: "luis@uncp.edu.pe",
      tipo: "estudiante",
    });
    abrir(`/eventos/${evento.id}`);
    const seleccion = await screen.findByLabelText("Inscribir participante");
    await usuario.selectOptions(seleccion, String(persona.id));
    await usuario.click(
      screen.getByRole("button", { name: "Inscribir", exact: true }),
    );
    await screen.findByRole("cell", { name: "Rosa Quispe Huamán" });
    const nuevaSeleccion = screen.getByLabelText("Inscribir participante");
    expect(
      within(nuevaSeleccion).queryByRole("option", { name: /Rosa/ }),
    ).not.toBeInTheDocument();
    expect(
      within(nuevaSeleccion).getByRole("option", { name: /Luis/ }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole("status")[0]).toHaveTextContent(
        "Inscripción registrada.",
      ),
    );
  });
});
