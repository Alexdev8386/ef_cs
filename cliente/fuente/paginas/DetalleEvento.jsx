import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import usarConsulta from "../ganchos/usarConsulta";
import Campo from "../componentes/Campo";
import Aviso from "../componentes/Aviso";
import EstadoCarga from "../componentes/EstadoCarga";
import TablaParticipantes from "../componentes/TablaParticipantes";
import {
  api,
  etiquetasTipo,
  formatearFecha,
  obtenerError,
} from "../servicios/api";

export default function DetalleEvento() {
  const { id } = useParams();
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const [revision, fijarRevision] = useState(0);
  const [participante, fijarParticipante] = useState("");
  const [ocupado, fijarOcupado] = useState(false);
  const [confirmando, fijarConfirmando] = useState(false);
  const [error, fijarError] = useState("");
  const [mensaje, fijarMensaje] = useState(ubicacion.state?.mensaje || "");
  const consulta = usarConsulta(`/eventos/${id}`, revision);
  const inscritos = usarConsulta(`/eventos/${id}/participantes`, revision);
  const participantes = usarConsulta("/participantes", revision);
  const evento = consulta.datos;
  const disponibles =
    participantes.datos?.filter(
      (persona) =>
        !inscritos.datos?.some((inscrito) => inscrito.id === persona.id),
    ) || [];
  const sinCupos = evento && evento.inscritos >= evento.capacidad;

  async function inscribir(peticion) {
    peticion.preventDefault();
    if (ocupado) return;
    fijarOcupado(true);
    fijarError("");
    fijarMensaje("");
    try {
      await api.post(`/eventos/${id}/inscripciones`, {
        participante_id: Number(participante),
      });
      fijarMensaje("Inscripción registrada.");
      fijarParticipante("");
      fijarRevision((anterior) => anterior + 1);
    } catch (fallo) {
      fijarError(obtenerError(fallo));
      if (fallo.response?.status === 409)
        fijarRevision((anterior) => anterior + 1);
    } finally {
      fijarOcupado(false);
    }
  }

  async function eliminar() {
    if (ocupado) return;
    fijarOcupado(true);
    fijarError("");
    try {
      await api.delete(`/eventos/${id}`);
      navegar("/eventos", {
        replace: true,
        state: { mensaje: "Evento eliminado." },
      });
    } catch (fallo) {
      fijarError(obtenerError(fallo));
    } finally {
      fijarOcupado(false);
    }
  }

  return (
    <>
      <Link className="enlace-volver" to="/eventos">
        Volver a eventos
      </Link>
      <EstadoCarga {...consulta} />
      {evento && (
        <>
          <div className="encabezado-pagina encabezado-detalle">
            <div>
              <p className="antetitulo">{etiquetasTipo[evento.tipo]}</p>
              <h1>{evento.titulo}</h1>
            </div>
            <div className="acciones-detalle">
              <Link
                className={`btn btn-outline-primary${ocupado ? " disabled" : ""}`}
                to={`/eventos/${id}/editar`}
              >
                Editar evento
              </Link>
              <button
                className="btn btn-outline-danger"
                disabled={ocupado}
                onClick={() => fijarConfirmando(true)}
              >
                Eliminar evento
              </button>
            </div>
          </div>
          <Aviso mensaje={error} />
          <Aviso mensaje={mensaje} tipo="success" />
          {confirmando && (
            <section
              className="confirmacion"
              aria-labelledby="confirmar-eliminacion"
            >
              <h2 id="confirmar-eliminacion">¿Eliminar este evento?</h2>
              <p>
                Se eliminarán también sus inscripciones. Los participantes
                conservarán su registro.
              </p>
              <div className="acciones-detalle">
                <button
                  className="btn btn-danger"
                  disabled={ocupado}
                  onClick={eliminar}
                >
                  {ocupado ? "Eliminando…" : "Confirmar eliminación"}
                </button>
                <button
                  className="btn btn-outline-secondary"
                  disabled={ocupado}
                  onClick={() => fijarConfirmando(false)}
                >
                  Cancelar
                </button>
              </div>
            </section>
          )}
          <section
            className="panel ficha-evento"
            aria-label="Información del evento"
          >
            <dl className="datos-evento">
              <div>
                <dt>Fecha</dt>
                <dd>{formatearFecha(evento.fecha)}</dd>
              </div>
              <div>
                <dt>Hora</dt>
                <dd>{evento.hora} h</dd>
              </div>
              <div>
                <dt>Inscritos</dt>
                <dd>
                  {evento.inscritos} / {evento.capacidad}
                  {sinCupos && <span className="sin-cupos">Sin cupos</span>}
                </dd>
              </div>
              <div className="dato-lugar">
                <dt>Lugar</dt>
                <dd>{evento.lugar}</dd>
              </div>
            </dl>
            <div className="descripcion-evento">
              <h2>Descripción</h2>
              <p>{evento.descripcion}</p>
            </div>
          </section>
          <section className="panel" aria-labelledby="inscritos-titulo">
            <div className="encabezado-panel">
              <h2 id="inscritos-titulo">Participantes inscritos</h2>
              <Link to="/participantes">Registrar participante</Link>
            </div>
            <div className="zona-inscripcion">
              <EstadoCarga {...participantes} />
              {participantes.datos &&
                inscritos.datos &&
                (sinCupos ? (
                  <p className="aviso-cupos" role="status">
                    El evento no tiene cupos disponibles.
                  </p>
                ) : disponibles.length ? (
                  <form className="formulario-inscripcion" onSubmit={inscribir}>
                    <Campo
                      nombre="participante"
                      etiqueta="Inscribir participante"
                      value={participante}
                      onChange={(peticion) =>
                        fijarParticipante(peticion.target.value)
                      }
                      required
                      disabled={ocupado}
                      opciones={disponibles.map((persona) => [
                        persona.id,
                        `${persona.nombres} ${persona.apellidos} · ${persona.correo}`,
                      ])}
                    />
                    <button className="btn btn-primary" disabled={ocupado}>
                      {ocupado ? "Inscribiendo…" : "Inscribir"}
                    </button>
                  </form>
                ) : (
                  <p className="texto-secundario">
                    No hay participantes pendientes de inscripción. Puedes
                    registrar un participante desde el enlace superior.
                  </p>
                ))}
            </div>
            <EstadoCarga {...inscritos} />
            {inscritos.datos && (
              <TablaParticipantes
                participantes={inscritos.datos}
                vacio="Este evento aún no tiene participantes inscritos."
              />
            )}
          </section>
        </>
      )}
    </>
  );
}
