import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "./estilos.css";
import Aplicacion from "./Aplicacion";

createRoot(document.getElementById("raiz")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Aplicacion />
    </BrowserRouter>
  </React.StrictMode>,
);
