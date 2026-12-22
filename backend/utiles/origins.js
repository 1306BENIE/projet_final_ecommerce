// Origines autorisées à appeler l'API (CORS) et à ouvrir un socket temps réel :
// dashboard (3000) et boutique (3001) par défaut.
// En production : CLIENT_URLS="https://dashboard.exemple.com,https://boutique.exemple.com"
const allowedOrigins = () =>
  (process.env.CLIENT_URLS || "http://localhost:3000,http://localhost:3001")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

module.exports = { allowedOrigins };
