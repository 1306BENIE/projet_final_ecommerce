// Base MongoDB jetable, en mémoire, pour les tests qui ont besoin de données
// réelles (propriété des produits, mises à jour atomiques...). Chaque fichier
// de test démarre sa propre instance : aucun risque de toucher la vraie base.
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let server;

const startDb = async () => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  // Les index uniques doivent exister avant les tests de doublons.
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
};

const stopDb = async () => {
  await mongoose.disconnect();
  await server?.stop();
};

const clearDb = () =>
  Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));

module.exports = { startDb, stopDb, clearDb };
