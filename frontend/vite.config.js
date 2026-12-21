import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// La boutique tourne sur le port 3001 (le dashboard occupe le 3000).
// strictPort : si le port est pris, Vite s'arrête au lieu d'en choisir un autre
// que le CORS du backend refuserait.
export default defineConfig({
  plugins: [react()],
  server: { port: 3001, strictPort: true },
  preview: { port: 3001, strictPort: true },
});
