import { etiquetasTipo } from "../servicios/api";

export default function TablaParticipantes({
  participantes,
  vacio = "No hay participantes registrados.",
}) {
  if (!participantes.length) return <p className="estado">{vacio}</p>;
  return (
    <div className="table-responsive">
      <table className="table tabla-agenda">
        <caption className="visually-hidden">Participantes</caption>
        <thead>
          <tr>
            <th scope="col">Participante</th>
            <th scope="col">Correo</th>
            <th scope="col">Tipo</th>
          </tr>
        </thead>
        <tbody>
          {participantes.map((participante) => (
            <tr key={participante.id}>
              <td className="nombre-tabla">
                {participante.nombres} {participante.apellidos}
              </td>
              <td>{participante.correo}</td>
              <td>{etiquetasTipo[participante.tipo]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
