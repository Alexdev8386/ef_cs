export default function Campo({
  nombre,
  etiqueta,
  error,
  opciones,
  multilinea,
  clase = "",
  ...propiedades
}) {
  const comunes = {
    id: nombre,
    name: nombre,
    className: `${opciones ? "form-select" : "form-control"}${error ? " is-invalid" : ""}`,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${nombre}-error` : undefined,
    ...propiedades,
  };
  return (
    <div className={`campo ${clase}`}>
      <label className="form-label" htmlFor={nombre}>
        {etiqueta}
      </label>
      {opciones ? (
        <select {...comunes}>
          <option value="">Seleccionar</option>
          {opciones.map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      ) : multilinea ? (
        <textarea rows="4" {...comunes} />
      ) : (
        <input {...comunes} />
      )}
      {error && (
        <div id={`${nombre}-error`} className="invalid-feedback">
          {error}
        </div>
      )}
    </div>
  );
}
