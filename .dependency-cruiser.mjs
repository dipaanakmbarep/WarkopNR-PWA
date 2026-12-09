/** @type {import('dependency-cruiser').IConfiguration} */
const config = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Warn on circular dependencies as they can cause runtime initialization issues",
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: "not-to-deprecated",
      severity: "warn",
      comment: "Warn on dependencies to deprecated modules",
      from: {},
      to: {
        dependencyTypes: ["deprecated"],
      },
    },
  ],
  options: {
    doNotFollow: {
      path: "node_modules",
    },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
    moduleSystems: ["es6", "cjs"],
    tsPreCompilationDeps: false,
  },
};

export default config;
