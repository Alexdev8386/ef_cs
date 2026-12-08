# Agenda universitaria

Gestión de eventos, participantes e inscripciones. React, Vite, React Router, Axios y Bootstrap en `cliente/`; API REST con Express y SQLite en `servidor/`.

Requiere Node.js 20.19 o superior y npm.

```sh
npm install
npm run dev
```

Abrir http://127.0.0.1:5173. La API se ejecuta en http://127.0.0.1:3001/api; Vite redirige las solicitudes `/api`.

```sh
npm test
npm run test:cobertura
npm run build
npm start
```

Después de compilar, `npm start` sirve la aplicación y la API en http://127.0.0.1:3001. `PORT` permite cambiar el puerto de producción.

Las pruebas Jest incluyen validaciones unitarias, componentes con React Testing Library, integración con SQLite y flujos funcionales de la interfaz contra la API real por HTTP. Usan bases independientes sin modificar los datos de la aplicación.

SQLite se ejecuta mediante `sql.js` y se guarda como archivo en `servidor/datos/eventos.sqlite` después de cada transacción, con reemplazo atómico. Ejecutar una sola instancia del servidor por archivo. Los datos ficticios de universidades peruanas se cargan una sola vez; las fechas y horas corresponden a Perú (UTC−5).

API: `GET/POST /api/eventos`, `GET/PUT/DELETE /api/eventos/:id`, `GET/POST /api/participantes`, `GET /api/eventos/:id/participantes` y `POST /api/eventos/:id/inscripciones` con `{ "participante_id": 1 }`.

```sh
npm run formatear
npm run verificar:formato
git log --oneline
```
