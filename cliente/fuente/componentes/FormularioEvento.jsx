import { useState } from "react";
import { Link } from "react-router-dom";
import Campo from "./Campo";
import Aviso from "./Aviso";
import { api, obtenerError } from "../servicios/api";

const eventoVacio = {
  titulo: "",
  descripcion: "",
  tipo: "",
  fecha: "",
  hora: "",
  lugar: "",
  capacidad: "",
};

export default function FormularioEvento({ inicial = eventoVacio, alGuardar }) {
  const [evento, fijarEvento] = useState(inicial);
  const [errores, fijarErrores] = useState({});
  const [error, fijarError] = useState("");
  const [guardando, fijarGuardando] = useState(false);

  function cambiar(peticion) {
    const { name: nombre, value: valor } = peticion.target;
    fijarEvento((anterior) => ({ ...anterior, [nombre]: valor }));
    fijarErrores((anteriores) => ({ ...anteriores, [nombre]: "" }));
  }

  async function guardar(peticion) {
    peticion.preventDefault();
    if (guardando) return;
    fijarGuardando(true);
    fijarError("");
    fijarErrores({});
    try {
      const datos = { ...evento, capacidad: Number(evento.capacidad) };
      const respuesta = inicial.id
        ? await api.put(`/eventos/${inicial.id}`, datos)
        : await api.post("/eventos", datos);
      alGuardar(respuesta.data);
    } catch (fallo) {
      fijarError(obtenerError(fallo));
      fijarErrores(fallo.response?.data?.errores || {});
    } finally {
      fijarGuardando(false);
    }
  }

  const propiedades = (nombre) => ({
    nombre,
    value: evento[nombre],
    onChange: cambiar,
    required: true,
    error: errores[nombre],
    disabled: guardando,
  });
  return (
    <form onSubmit={guardar} className="panel formulario">
      <Aviso mensaje={error} />
      <div className="rejilla-formulario">
        <Campo
          {...propiedades("titulo")}
          etiqueta="Título"
          maxLength={160}
          clase="ancho-completo"
        />
        <Campo
          {...propiedades("descripcion")}
          etiqueta="Descripción"
          multilinea
          maxLength={2000}
          clase="ancho-completo"
        />
        <Campo
          {...propiedades("tipo")}
          etiqueta="Tipo de evento"
          opciones={["conferencia", "taller", "seminario"].map((tipo) => [
            tipo,
            tipo[0].toUpperCase() + tipo.slice(1),
          ])}
        />
        <Campo
          {...propiedades("capacidad")}
          etiqueta="Capacidad de participantes"
          type="number"
          min="1"
          max="100000"
          step="1"
        />
        <Campo
          {...propiedades("fecha")}
          etiqueta="Fecha"
          type="date"
          min="0001-01-01"
          max="9999-12-31"
        />
        <Campo {...propiedades("hora")} etiqueta="Hora" type="time" />
        <Campo
          {...propiedades("lugar")}
          etiqueta="Lugar"
          maxLength={200}
          clase="ancho-completo"
        />
      </div>
      <div className="acciones-formulario">
        <button className="btn btn-primary" disabled={guardando}>
          {guardando
            ? "Guardando…"
            : inicial.id
              ? "Guardar cambios"
              : "Registrar evento"}
        </button>
        <Link
          className={`btn btn-outline-secondary${guardando ? " disabled" : ""}`}
          to={inicial.id ? `/eventos/${inicial.id}` : "/eventos"}
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
