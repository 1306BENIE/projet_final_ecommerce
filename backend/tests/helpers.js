// Outils communs aux tests. À importer AVANT ../app : les variables
// d'environnement doivent exister au moment où l'application est chargée.
process.env.TOKEN_SECRET = "test-secret-de-test-suffisamment-long-0123456789";
process.env.CLIENT_URLS = "http://localhost:3000";

const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

// Sans connexion, une requête MongoDB échoue immédiatement au lieu d'attendre :
// si un test atteint la base par erreur, il échoue clairement.
mongoose.set("bufferCommands", false);

const randomId = () => new mongoose.Types.ObjectId().toString();

const tokenFor = (role, id = randomId()) =>
  jwt.sign({ id: String(id), role }, process.env.TOKEN_SECRET, { expiresIn: "5m" });

// En-tête Cookie d'un utilisateur connecté avec ce rôle (identifiant aléatoire).
const asRole = (role) => `accessToken=${tokenFor(role)}`;

// En-tête Cookie d'un utilisateur précis (créé en base par le test).
const cookieFor = (user) => `accessToken=${tokenFor(user.role, user._id)}`;

// En-tête Cookie d'un client de la boutique (cookie distinct : customerToken).
// tv : version des sessions copiée dans le jeton (voir customerModel.tokenVersion).
const customerCookie = (customer, tv = customer.tokenVersion ?? 0) =>
  `customerToken=${jwt.sign({ id: String(customer._id), role: "customer", tv }, process.env.TOKEN_SECRET, { expiresIn: "5m" })}`;

// Cookie renvoyé par une réponse (Set-Cookie), prêt à être renvoyé tel quel.
const cookieFrom = (res, name) =>
  (res.headers["set-cookie"] || []).map((c) => c.split(";")[0]).find((c) => c.startsWith(`${name}=`));

module.exports = { tokenFor, asRole, cookieFor, customerCookie, cookieFrom, randomId };
