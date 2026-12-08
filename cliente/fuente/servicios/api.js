import axios from "axios";

export const api = axios.create({ baseURL: "/api", timeout: 10000 });

export function obtenerError(error) {
  return (
    error.response?.data?.mensaje ||
    "No se pudo conectar con el servidor. Inténtalo nuevamente."
  );
}

export const etiquetasTipo = {
  conferencia: "Conferencia",
  taller: "Taller",
  seminario: "Seminario",
  estudiante: "Estudiante",
  docente: "Docente",
};

export function formatearFecha(fecha) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${fecha}T12:00:00Z`));
}
