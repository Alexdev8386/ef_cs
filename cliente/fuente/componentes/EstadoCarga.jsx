export default function EstadoCarga({ cargando, error, reintentar }) {
  if (cargando)
    return (
      <p className="estado" role="status">
        Cargando…
      </p>
    );
  if (!error) return null;
  return (
    <div className="alert alert-danger" role="alert">
      <p>{error}</p>
      <button className="btn btn-outline-danger btn-sm" onClick={reintentar}>
        Reintentar
      </button>
    </div>
  );
}
