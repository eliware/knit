import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const repositoryRoot = dirname(fileURLToPath(import.meta.url));
export default {
  context: repositoryRoot,
  mode: "production",
  target: "web",
  entry: { dashboard: "./src/frontend/dashboard.mjs" },
  output: { path: resolve(repositoryRoot, "dist"), filename: "[name].js", clean: true },
};
