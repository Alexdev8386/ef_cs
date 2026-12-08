const tiposEvento = ["conferencia", "taller", "seminario"];
const tiposParticipante = ["estudiante", "docente"];

function limpiarTexto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function validarEvento(datos = {}) {
  const evento = Object.fromEntries(
    ["titulo", "descripcion", "tipo", "fecha", "hora", "lugar"].map((campo) => [
      campo,
      limpiarTexto(datos[campo]),
    ]),
  );
  const errores = {};
  for (const [campo, valor] of Object.entries(evento)) {
    if (!valor) errores[campo] = "Este campo es obligatorio.";
  }
  if (!tiposEvento.includes(evento.tipo))
    errores.tipo = "Selecciona un tipo de evento válido.";
  const fecha = new Date(`${evento.fecha}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(evento.fecha) ||
    Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== evento.fecha
  ) {
    errores.fecha = "Ingresa una fecha válida.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(evento.hora))
    errores.hora = "Ingresa una hora válida.";
  evento.capacidad =
    typeof datos.capacidad === "number" ||
    (typeof datos.capacidad === "string" && /^\d+$/.test(datos.capacidad))
      ? Number(datos.capacidad)
      : NaN;
  if (
    !Number.isSafeInteger(evento.capacidad) ||
    evento.capacidad < 1 ||
    evento.capacidad > 100000
  )
    errores.capacidad = "La capacidad debe ser un entero entre 1 y 100000.";
  for (const [campo, maximo] of [
    ["titulo", 160],
    ["descripcion", 2000],
    ["lugar", 200],
  ]) {
    if (evento[campo].length > maximo)
      errores[campo] = `Máximo ${maximo} caracteres.`;
  }
  return { valor: evento, errores };
}

function validarParticipante(datos = {}) {
  const participante = Object.fromEntries(
    ["nombres", "apellidos", "correo", "tipo"].map((campo) => [
      campo,
      limpiarTexto(datos[campo]),
    ]),
  );
  participante.correo = participante.correo.toLowerCase();
  const errores = {};
  for (const [campo, valor] of Object.entries(participante)) {
    if (!valor) errores[campo] = "Este campo es obligatorio.";
  }
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participante.correo) ||
    participante.correo.length > 254
  )
    errores.correo = "Ingresa un correo válido.";
  if (!tiposParticipante.includes(participante.tipo))
    errores.tipo = "Selecciona estudiante o docente.";
  for (const campo of ["nombres", "apellidos"]) {
    if (participante[campo].length > 100)
      errores[campo] = "Máximo 100 caracteres.";
  }
  return { valor: participante, errores };
}

module.exports = { validarEvento, validarParticipante };
