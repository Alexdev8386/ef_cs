import { useEffect, useState } from "react";
import { api, obtenerError } from "../servicios/api";

export default function usarConsulta(ruta, revision = 0) {
  const [estado, fijarEstado] = useState({
    datos: null,
    cargando: true,
    error: "",
  });
  const [intento, fijarIntento] = useState(0);
  useEffect(() => {
    const controlador = new AbortController();
    fijarEstado({ datos: null, cargando: true, error: "" });
    api
      .get(ruta, { signal: controlador.signal })
      .then(({ data: datos }) => {
        if (!controlador.signal.aborted)
          fijarEstado({ datos, cargando: false, error: "" });
      })
      .catch((error) => {
        if (!controlador.signal.aborted)
          fijarEstado({
            datos: null,
            cargando: false,
            error: obtenerError(error),
          });
      });
    return () => controlador.abort();
  }, [ruta, revision, intento]);
  return {
    ...estado,
    reintentar: () => fijarIntento((anterior) => anterior + 1),
  };
}
