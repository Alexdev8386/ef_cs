const { resolve } = require("node:path");
const { crearBaseDatos } = require("./base-datos");
const { crearAplicacion } = require("./aplicacion");

async function iniciar() {
  const base = await crearBaseDatos({
    archivo: resolve(__dirname, "../datos/eventos.sqlite"),
  });
  const puerto = Number(process.env.PORT) || 3001;
  const servidor = crearAplicacion(base).listen(puerto, "127.0.0.1", () => {
    console.log(`Agenda universitaria: http://127.0.0.1:${puerto}`);
  });
  for (const senal of ["SIGINT", "SIGTERM"]) {
    process.once(senal, () =>
      servidor.close(() => {
        base.cerrar();
        process.exit(0);
      }),
    );
  }
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error.message);
  process.exitCode = 1;
});
