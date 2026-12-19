require("dotenv").config();
const app = require("./app");
const connectToDatabase = require("./utiles/db");

const PORT = process.env.PORT || 5000;

const start = async () => {
  if (!process.env.TOKEN_SECRET || process.env.TOKEN_SECRET.length < 32) {
    console.error("TOKEN_SECRET manquant ou trop court (32 caractères minimum).");
    process.exit(1);
  }
  await connectToDatabase();
  app.listen(PORT, () => {
    console.log(`le serveur a bien demaré sur le port http://localhost:${PORT}`);
  });
};

start();
