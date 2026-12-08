import { useEffect } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Eventos from "./paginas/Eventos";
import EditarEvento from "./paginas/EditarEvento";
import DetalleEvento from "./paginas/DetalleEvento";
import Participantes from "./paginas/Participantes";

export default function Aplicacion() {
  const ubicacion = useLocation();
  useEffect(() => {
    const titulo = document.querySelector("h1");
    document.title = titulo
      ? `${titulo.textContent} · Agenda universitaria`
      : "Agenda universitaria";
  }, [ubicacion.pathname]);
  return (
    <div className="aplicacion">
      <a className="saltar-contenido" href="#contenido">
        Ir al contenido
      </a>
      <aside className="barra-lateral">
        <Link to="/eventos" className="marca">
          <span className="marca-sello" aria-hidden="true">
            AU
          </span>
          <span>
            Agenda
            <br />
            <strong>universitaria</strong>
          </span>
        </Link>
        <nav aria-label="Navegación principal">
          <NavLink to="/eventos">Eventos</NavLink>
          <NavLink to="/participantes">Participantes</NavLink>
        </nav>
        <div className="pie-lateral">
          Perú<span>Hora local · UTC−5</span>
        </div>
      </aside>
      <main id="contenido" className="contenido">
        <Routes>
          <Route path="/" element={<Navigate to="/eventos" replace />} />
          <Route path="/eventos" element={<Eventos />} />
          <Route path="/eventos/nuevo" element={<EditarEvento />} />
          <Route path="/eventos/:id" element={<DetalleEvento />} />
          <Route path="/eventos/:id/editar" element={<EditarEvento />} />
          <Route path="/participantes" element={<Participantes />} />
          <Route
            path="*"
            element={
              <>
                <h1>Página no encontrada</h1>
                <Link to="/eventos">Volver a eventos</Link>
              </>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
