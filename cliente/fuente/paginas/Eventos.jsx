import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import usarConsulta from "../ganchos/usarConsulta";
import EstadoCarga from "../componentes/EstadoCarga";
import Aviso from "../componentes/Aviso";
import { etiquetasTipo, formatearFecha } from "../servicios/api";

export default function Eventos() {
  const [texto, fijarTexto] = useState("");
  const [busqueda, fijarBusqueda] = useState("");
  const consulta = usarConsulta(
    `/eventos?busqueda=${encodeURIComponent(busqueda)}`,
  );
  const ubicacion = useLocation();
  return (
    <>
      <div className="encabezado-pagina">
        <div>
          <p className="antetitulo">Agenda académica</p>
          <h1>Eventos</h1>
        </div>
        <Link to="/eventos/nuevo" className="btn btn-primary">
          Nuevo evento
        </Link>
      </div>
      <Aviso mensaje={ubicacion.state?.mensaje} tipo="success" />
      <section className="panel" aria-label="Listado de eventos">
        <form
          className="buscador"
          onSubmit={(peticion) => {
            peticion.preventDefault();
            fijarBusqueda(texto.trim());
          }}
          role="search"
        >
          <div className="buscador-campo">
            <label htmlFor="busqueda" className="form-label">
              Buscar eventos
            </label>
            <input
              className="form-control"
              id="busqueda"
              type="search"
              placeholder="Título, tipo o lugar"
              value={texto}
              onChange={(peticion) => fijarTexto(peticion.target.value)}
            />
          </div>
          <button className="btn btn-outline-primary">Buscar</button>
          {busqueda && (
            <button
              type="button"
              className="btn btn-link"
              onClick={() => {
                fijarTexto("");
                fijarBusqueda("");
              }}
            >
              Limpiar
            </button>
          )}
        </form>
        <EstadoCarga {...consulta} />
        {consulta.datos && (
          <>
            <div className="resumen-tabla">
              {consulta.datos.length}{" "}
              {consulta.datos.length === 1 ? "evento" : "eventos"}
              {busqueda && ` para “${busqueda}”`}
            </div>
            {consulta.datos.length ? (
              <div className="table-responsive">
                <table className="table tabla-agenda tabla-eventos">
                  <caption className="visually-hidden">
                    Eventos universitarios
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Evento</th>
                      <th scope="col">Fecha y hora</th>
                      <th scope="col">Lugar</th>
                      <th scope="col">Inscritos</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {consulta.datos.map((evento) => (
                      <tr key={evento.id}>
                        <td>
                          <span className={`etiqueta etiqueta-${evento.tipo}`}>
                            {etiquetasTipo[evento.tipo]}
                          </span>
                          <Link
                            className="titulo-evento"
                            to={`/eventos/${evento.id}`}
                          >
                            {evento.titulo}
                          </Link>
                        </td>
                        <td className="fecha-tabla">
                          <span>{formatearFecha(evento.fecha)}</span>
                          <span className="texto-secundario">
                            {evento.hora} h
                          </span>
                        </td>
                        <td className="lugar-tabla">{evento.lugar}</td>
                        <td>
                          <span className="cupo">
                            {evento.inscritos}{" "}
                            <span className="texto-secundario">
                              / {evento.capacidad}
                            </span>
                          </span>
                          {evento.inscritos >= evento.capacidad && (
                            <span className="sin-cupos">Sin cupos</span>
                          )}
                        </td>
                        <td>
                          <div className="acciones-tabla">
                            <Link
                              to={`/eventos/${evento.id}`}
                              aria-label={`Ver ${evento.titulo}`}
                            >
                              Ver
                            </Link>
                            <Link
                              to={`/eventos/${evento.id}/editar`}
                              aria-label={`Editar ${evento.titulo}`}
                            >
                              Editar
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="estado">
                {busqueda
                  ? "No se encontraron eventos con esa búsqueda."
                  : "No hay eventos registrados."}
              </p>
            )}
          </>
        )}
      </section>
    </>
  );
}
