import { Link, useNavigate, useParams } from "react-router-dom";
import FormularioEvento from "../componentes/FormularioEvento";
import EstadoCarga from "../componentes/EstadoCarga";
import usarConsulta from "../ganchos/usarConsulta";

function EditorExistente({ id, alGuardar }) {
  const consulta = usarConsulta(`/eventos/${id}`);
  return (
    <>
      <EstadoCarga {...consulta} />
      {consulta.datos && (
        <FormularioEvento
          key={consulta.datos.id}
          inicial={consulta.datos}
          alGuardar={alGuardar}
        />
      )}
    </>
  );
}

export default function EditarEvento() {
  const { id } = useParams();
  const navegar = useNavigate();
  const guardar = (evento) =>
    navegar(`/eventos/${evento.id}`, {
      replace: true,
      state: { mensaje: id ? "Evento actualizado." : "Evento registrado." },
    });
  return (
    <>
      <Link className="enlace-volver" to={id ? `/eventos/${id}` : "/eventos"}>
        Volver {id ? "al evento" : "a eventos"}
      </Link>
      <div className="encabezado-pagina">
        <div>
          <p className="antetitulo">Eventos</p>
          <h1>{id ? "Editar evento" : "Nuevo evento"}</h1>
        </div>
      </div>
      {id ? (
        <EditorExistente id={id} alGuardar={guardar} />
      ) : (
        <FormularioEvento alGuardar={guardar} />
      )}
    </>
  );
}
