import { useState } from "react";
import Campo from "../componentes/Campo";
import Aviso from "../componentes/Aviso";
import EstadoCarga from "../componentes/EstadoCarga";
import TablaParticipantes from "../componentes/TablaParticipantes";
import usarConsulta from "../ganchos/usarConsulta";
import { api, obtenerError } from "../servicios/api";

const participanteVacio = { nombres: "", apellidos: "", correo: "", tipo: "" };

export default function Participantes() {
  const [participante, fijarParticipante] = useState(participanteVacio);
  const [revision, fijarRevision] = useState(0);
  const [guardando, fijarGuardando] = useState(false);
  const [error, fijarError] = useState("");
  const [mensaje, fijarMensaje] = useState("");
  const [errores, fijarErrores] = useState({});
  const consulta = usarConsulta("/participantes", revision);

  async function registrar(peticion) {
    peticion.preventDefault();
    if (guardando) return;
    fijarGuardando(true);
    fijarError("");
    fijarMensaje("");
    fijarErrores({});
    try {
      await api.post("/participantes", participante);
      fijarParticipante(participanteVacio);
      fijarMensaje("Participante registrado.");
      fijarRevision((anterior) => anterior + 1);
    } catch (fallo) {
      fijarError(obtenerError(fallo));
      fijarErrores(fallo.response?.data?.errores || {});
    } finally {
      fijarGuardando(false);
    }
  }

  const propiedades = (nombre) => ({
    nombre,
    value: participante[nombre],
    required: true,
    disabled: guardando,
    error: errores[nombre],
    onChange: (peticion) => {
      fijarParticipante((anterior) => ({
        ...anterior,
        [nombre]: peticion.target.value,
      }));
      fijarErrores((anteriores) => ({ ...anteriores, [nombre]: "" }));
    },
  });
  return (
    <>
      <div className="encabezado-pagina">
        <div>
          <p className="antetitulo">Comunidad universitaria</p>
          <h1>Participantes</h1>
        </div>
      </div>
      <section
        className="panel formulario"
        aria-labelledby="registro-participante"
      >
        <h2 id="registro-participante">Registrar participante</h2>
        <Aviso mensaje={error} />
        <Aviso mensaje={mensaje} tipo="success" />
        <form onSubmit={registrar}>
          <div className="rejilla-formulario participantes-formulario">
            <Campo
              {...propiedades("nombres")}
              etiqueta="Nombres"
              autoComplete="given-name"
              maxLength={100}
            />
            <Campo
              {...propiedades("apellidos")}
              etiqueta="Apellidos"
              autoComplete="family-name"
              maxLength={100}
            />
            <Campo
              {...propiedades("correo")}
              etiqueta="Correo"
              type="email"
              autoComplete="email"
              maxLength={254}
            />
            <Campo
              {...propiedades("tipo")}
              etiqueta="Tipo de participante"
              opciones={[
                ["estudiante", "Estudiante"],
                ["docente", "Docente"],
              ]}
            />
          </div>
          <div className="acciones-formulario">
            <button className="btn btn-primary" disabled={guardando}>
              {guardando ? "Registrando…" : "Registrar participante"}
            </button>
          </div>
        </form>
      </section>
      <section className="panel" aria-labelledby="participantes-registrados">
        <div className="encabezado-panel">
          <h2 id="participantes-registrados">Participantes registrados</h2>
          {consulta.datos && (
            <span className="texto-secundario">
              {consulta.datos.length} en total
            </span>
          )}
        </div>
        <EstadoCarga {...consulta} />
        {consulta.datos && (
          <TablaParticipantes participantes={consulta.datos} />
        )}
      </section>
    </>
  );
}
