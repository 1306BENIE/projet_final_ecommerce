require("dotenv").config();
const http = require("http");
const app = require("./app");
const { initSocket } = require("./realtime/socket");
const connectToDatabase = require("./utiles/db");
const { expireStaleOrders } = require("./services/orders");

const PORT = process.env.PORT || 5000;

// Toutes les 5 minutes : les commandes non payées dans le délai sont annulées
// et leur stock rendu (en plus du webhook checkout.session.expired).
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const sweepOrders = () =>
  expireStaleOrders().catch((error) => console.error("Balayage des commandes impossible :", error.message));

const start = async () => {
  if (!process.env.TOKEN_SECRET || process.env.TOKEN_SECRET.length < 32) {
    console.error("TOKEN_SECRET manquant ou trop court (32 caractères minimum).");
    process.exit(1);
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn("STRIPE_SECRET_KEY absent : la boutique fonctionne, mais le paiement des commandes est désactivé.");
  } else if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.warn("STRIPE_WEBHOOK_SECRET absent : les paiements sont confirmés au retour du client et par le balayage, pas par le webhook.");
  }
  await connectToDatabase();
  // Même port pour l'API et le temps réel (socket.io).
  const server = http.createServer(app);
  initSocket(server);
  server.listen(PORT, () => {
    console.log(`le serveur a bien demaré sur le port http://localhost:${PORT}`);
  });
  sweepOrders();
  setInterval(sweepOrders, SWEEP_INTERVAL_MS).unref();
};

start();
