// Tests de sécurité de l'API, sans base de données : chaque cas est refusé
// AVANT tout accès à MongoDB (authentification, rôle, validation).
// Lancer : npm test
process.env.TOKEN_SECRET = "test-secret-de-test-suffisamment-long-0123456789";
process.env.CLIENT_URLS = "http://localhost:3000";

const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const app = require("../app");

// Sans connexion, une requête MongoDB échoue immédiatement au lieu d'attendre :
// si un test atteint la base par erreur, il échoue clairement.
mongoose.set("bufferCommands", false);

const tokenFor = (role) =>
  jwt.sign({ id: new mongoose.Types.ObjectId().toString(), role }, process.env.TOKEN_SECRET, {
    expiresIn: "5m",
  });
const asRole = (role) => `accessToken=${tokenFor(role)}`;

describe("Authentification", () => {
  test("GET /api/get-user sans cookie → 401", async () => {
    const res = await request(app).get("/api/get-user");
    assert.equal(res.status, 401);
  });

  test("GET /api/get-user avec un jeton signé par un autre secret → 401", async () => {
    const forged = jwt.sign({ id: "x", role: "admin" }, "un-autre-secret");
    const res = await request(app).get("/api/get-user").set("Cookie", `accessToken=${forged}`);
    assert.equal(res.status, 401);
  });

  test("GET /api/get-user avec un jeton expiré → 401", async () => {
    const expired = jwt.sign({ id: "x", role: "admin", exp: Math.floor(Date.now() / 1000) - 60 }, process.env.TOKEN_SECRET);
    const res = await request(app).get("/api/get-user").set("Cookie", `accessToken=${expired}`);
    assert.equal(res.status, 401);
  });

  test("POST /api/logout efface le cookie avec les bons attributs", async () => {
    const res = await request(app).post("/api/logout");
    assert.equal(res.status, 200);
    const cookie = res.headers["set-cookie"].join(";");
    assert.match(cookie, /accessToken=;/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
  });
});

describe("Contrôle des rôles", () => {
  test("un vendeur ne peut pas créer de catégorie → 403", async () => {
    const res = await request(app).post("/api/category-add").set("Cookie", asRole("seller"));
    assert.equal(res.status, 403);
  });

  test("un client ne peut pas lister les catégories du dashboard → 403", async () => {
    const res = await request(app).get("/api/category-get").set("Cookie", asRole("customer"));
    assert.equal(res.status, 403);
  });

  test("un admin sans nom ni image reçoit une erreur de validation → 400", async () => {
    const res = await request(app)
      .post("/api/category-add")
      .set("Cookie", asRole("admin"))
      .field("name", "   ");
    assert.equal(res.status, 400);
  });
});

describe("Validation des entrées", () => {
  test("injection d'opérateur MongoDB dans l'email → 400", async () => {
    const res = await request(app)
      .post("/api/admin-login")
      .send({ email: { $ne: null }, password: "x" });
    assert.equal(res.status, 400);
  });

  test("mot de passe qui n'est pas une chaîne → 400", async () => {
    const res = await request(app)
      .post("/api/seller-login")
      .send({ email: "a@b.com", password: { $gt: "" } });
    assert.equal(res.status, 400);
  });

  test("email invalide → 400", async () => {
    const res = await request(app).post("/api/admin-login").send({ email: "pas-un-email", password: "x" });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Email invalide");
  });

  test("inscription avec un mot de passe trop court → 400", async () => {
    const res = await request(app)
      .post("/api/seller-register")
      .send({ name: "Benie", email: "a@b.com", password: "123" });
    assert.equal(res.status, 400);
  });

  test("JSON malformé → 400 et pas de trace d'erreur", async () => {
    const res = await request(app)
      .post("/api/admin-login")
      .set("Content-Type", "application/json")
      .send('{"email": ');
    assert.equal(res.status, 400);
    assert.doesNotMatch(JSON.stringify(res.body), /at |SyntaxError/);
  });
});

describe("Configuration", () => {
  test("route inconnue → 404 en JSON", async () => {
    const res = await request(app).get("/api/n-existe-pas");
    assert.equal(res.status, 404);
    assert.equal(res.body.error, "Ressource introuvable");
  });

  test("CORS : une origine non autorisée ne reçoit pas d'en-tête d'autorisation", async () => {
    const res = await request(app).get("/api/n-existe-pas").set("Origin", "https://site-pirate.com");
    assert.equal(res.headers["access-control-allow-origin"], undefined);
  });

  test("l'en-tête X-Powered-By n'est pas exposé", async () => {
    const res = await request(app).get("/api/n-existe-pas");
    assert.equal(res.headers["x-powered-by"], undefined);
  });
});
