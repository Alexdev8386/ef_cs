export default function Aviso({ mensaje, tipo = "danger" }) {
  if (!mensaje) return null;
  return (
    <div
      className={`alert alert-${tipo}`}
      role={tipo === "danger" ? "alert" : "status"}
    >
      {mensaje}
    </div>
  );
}
