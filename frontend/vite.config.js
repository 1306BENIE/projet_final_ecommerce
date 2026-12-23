import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Pages privées ou sans intérêt pour les moteurs de recherche.
const PRIVATE_PATHS = ["/cart", "/checkout", "/account", "/login", "/register"];

// robots.txt généré à partir de la configuration : il indique aux moteurs de
// recherche les pages à ignorer et l'adresse du plan du site (servi par l'API,
// GET /api/sitemap.xml). VITE_SITEMAP_URL permet de donner une autre adresse.
const robotsTxt = (env) => {
  const site = (env.VITE_SITE_URL || "http://localhost:3001").replace(/\/+$/, "");
  const api = env.VITE_API_URL || "http://localhost:5000/api";
  const sitemap = env.VITE_SITEMAP_URL || `${new URL(api, `${site}/`).href.replace(/\/+$/, "")}/sitemap.xml`;
  return ["User-agent: *", ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`), "", `Sitemap: ${sitemap}`, ""].join("\n");
};

const robotsPlugin = (env) => ({
  name: "robots-txt",
  // En développement : servi à la volée.
  configureServer(server) {
    server.middlewares.use("/robots.txt", (req, res) => {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end(robotsTxt(env));
    });
  },
  // Au build : écrit dans dist/.
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt(env) });
  },
});

// La boutique tourne sur le port 3001 (le dashboard occupe le 3000).
// strictPort : si le port est pris, Vite s'arrête au lieu d'en choisir un autre
// que le CORS du backend refuserait.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [react(), robotsPlugin(env)],
    server: { port: 3001, strictPort: true },
    preview: { port: 3001, strictPort: true },
  };
});
