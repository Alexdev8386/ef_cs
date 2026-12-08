const {
  validarEvento,
  validarParticipante,
} = require("../fuente/validaciones");

const evento = {
  titulo: " Ciencia andina ",
  descripcion: " Investigación ",
  tipo: "taller",
  fecha: "2028-02-29",
  hora: "09:30",
  lugar: " UNCP ",
  capacidad: "25",
};

describe("Validaciones unitarias", () => {
  test("normaliza los datos válidos de un evento", () => {
    const resultado = validarEvento(evento);
    expect(resultado.errores).toEqual({});
    expect(resultado.valor).toMatchObject({
      titulo: "Ciencia andina",
      lugar: "UNCP",
      capacidad: 25,
    });
  });
  test("exige todos los campos del evento", () => {
    expect(Object.keys(validarEvento().errores).sort()).toEqual([
      "capacidad",
      "descripcion",
      "fecha",
      "hora",
      "lugar",
      "tipo",
      "titulo",
    ]);
  });
  test.each(["2027-02-29", "2027-04-31", "18/03/2027", "", "2027-13-01"])(
    "rechaza la fecha %s",
    (fecha) => {
      expect(validarEvento({ ...evento, fecha }).errores.fecha).toBeDefined();
    },
  );
  test.each([0, -2, 1.5, "dos", true, null, 100001, "1e2", ""])(
    "rechaza la capacidad %s",
    (capacidad) => {
      expect(
        validarEvento({ ...evento, capacidad }).errores.capacidad,
      ).toBeDefined();
    },
  );
  test.each(["24:00", "09:60", "9:00"])("rechaza la hora %s", (hora) => {
    expect(validarEvento({ ...evento, hora }).errores.hora).toBeDefined();
  });
  test("rechaza tipos y longitudes de texto no permitidos", () => {
    expect(
      validarEvento({
        ...evento,
        tipo: "festival",
        titulo: "a".repeat(161),
        descripcion: "b".repeat(2001),
        lugar: "c".repeat(201),
      }).errores,
    ).toEqual(
      expect.objectContaining({
        tipo: expect.any(String),
        titulo: expect.any(String),
        descripcion: expect.any(String),
        lugar: expect.any(String),
      }),
    );
  });
  test("normaliza nombres y correo del participante", () => {
    expect(
      validarParticipante({
        nombres: " Ana ",
        apellidos: " Quispe ",
        correo: " ANA@UNCP.EDU.PE ",
        tipo: "estudiante",
      }),
    ).toEqual({
      valor: {
        nombres: "Ana",
        apellidos: "Quispe",
        correo: "ana@uncp.edu.pe",
        tipo: "estudiante",
      },
      errores: {},
    });
  });
  test("exige campos, correo y tipo de participante válidos", () => {
    expect(Object.keys(validarParticipante().errores).sort()).toEqual([
      "apellidos",
      "correo",
      "nombres",
      "tipo",
    ]);
    expect(
      validarParticipante({
        nombres: "a".repeat(101),
        apellidos: "b".repeat(101),
        correo: "sin-correo",
        tipo: "invitado",
      }).errores,
    ).toEqual({
      nombres: expect.any(String),
      apellidos: expect.any(String),
      correo: expect.any(String),
      tipo: expect.any(String),
    });
  });
});
