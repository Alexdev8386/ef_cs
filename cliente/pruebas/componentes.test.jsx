import { render, screen } from "@testing-library/react";
import usuario from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Campo from "../fuente/componentes/Campo";
import Aviso from "../fuente/componentes/Aviso";
import EstadoCarga from "../fuente/componentes/EstadoCarga";
import TablaParticipantes from "../fuente/componentes/TablaParticipantes";
import FormularioEvento from "../fuente/componentes/FormularioEvento";
import { api, formatearFecha, obtenerError } from "../fuente/servicios/api";

afterEach(() => jest.restoreAllMocks());

describe("Componentes reutilizables", () => {
  test("asocia la etiqueta y el error con su campo", () => {
    render(
      <Campo
        nombre="correo"
        etiqueta="Correo"
        type="email"
        error="Ingresa un correo válido."
      />,
    );
    expect(screen.getByLabelText("Correo")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Correo")).toHaveAccessibleDescription(
      "Ingresa un correo válido.",
    );
  });
  test("presenta avisos accesibles de error y confirmación", () => {
    const { rerender } = render(<Aviso mensaje="Fallo al guardar." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Fallo al guardar.");
    rerender(<Aviso mensaje="Evento registrado." tipo="success" />);
    expect(screen.getByRole("status")).toHaveTextContent("Evento registrado.");
  });
  test("permite reintentar una consulta fallida", async () => {
    const reintentar = jest.fn();
    render(<EstadoCarga error="No hay conexión." reintentar={reintentar} />);
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reintentar).toHaveBeenCalledTimes(1);
  });
  test("muestra una tabla accesible con los datos del participante", () => {
    render(
      <TablaParticipantes
        participantes={[
          {
            id: 1,
            nombres: "Ana",
            apellidos: "Quispe",
            correo: "ana@uncp.edu.pe",
            tipo: "docente",
          },
        ]}
      />,
    );
    expect(
      screen.getByRole("table", { name: "Participantes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("cell", { name: "Ana Quispe" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Docente" })).toBeInTheDocument();
  });
  test("no envía un formulario de evento con campos obligatorios vacíos", async () => {
    const enviar = jest.spyOn(api, "post");
    render(
      <MemoryRouter>
        <FormularioEvento alGuardar={jest.fn()} />
      </MemoryRouter>,
    );
    await usuario.click(
      screen.getByRole("button", { name: "Registrar evento" }),
    );
    expect(screen.getByLabelText("Título")).toBeInvalid();
    expect(screen.getByLabelText("Fecha")).toBeRequired();
    expect(enviar).not.toHaveBeenCalled();
  });
  test("formatea fechas sin desplazarlas por la zona horaria y extrae errores", () => {
    expect(formatearFecha("2027-03-18")).toContain("18");
    expect(
      obtenerError({ response: { data: { mensaje: "Sin cupos." } } }),
    ).toBe("Sin cupos.");
    expect(obtenerError({})).toContain("No se pudo conectar");
  });
});
