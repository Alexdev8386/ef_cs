module.exports = {
  projects: [
    {
      displayName: "servidor",
      testEnvironment: "node",
      testMatch: ["<rootDir>/servidor/pruebas/**/*.test.js"],
    },
    {
      displayName: "cliente",
      testEnvironment: "jsdom",
      testEnvironmentOptions: {
        customExportConditions: ["node", "node-addons"],
      },
      testMatch: ["<rootDir>/cliente/pruebas/**/*.test.jsx"],
      transform: { "^.+\\.[jt]sx?$": "babel-jest" },
      setupFilesAfterEnv: ["<rootDir>/cliente/pruebas/preparacion.js"],
      moduleNameMapper: {
        "\\.(css)$": "<rootDir>/cliente/pruebas/estilos.cjs",
      },
    },
  ],
  collectCoverageFrom: [
    "servidor/fuente/**/*.js",
    "cliente/fuente/**/*.{js,jsx}",
    "!**/inicio.*",
  ],
};
