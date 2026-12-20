// Tests des routes de catégories, sans base de données : authentification,
// rôle, format de l'identifiant et validation sont vérifiés avant MongoDB.
const { asRole, randomId } = require("./helpers");
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const { slugify } = require("../utiles/upload");
const { publicIdFromUrl } = require("../utiles/cloudinary");

describe("PUT /api/category-update/:id", () => {
  test("sans être connecté → 401", async () => {
    const res = await request(app).put(`/api/category-update/${randomId()}`);
    assert.equal(res.status, 401);
  });

  test("un vendeur ne peut pas modifier une catégorie → 403", async () => {
    const res = await request(app).put(`/api/category-update/${randomId()}`).set("Cookie", asRole("seller"));
    assert.equal(res.status, 403);
  });

  test("identifiant mal formé → 400", async () => {
    const res = await request(app).put("/api/category-update/abc").set("Cookie", asRole("admin"));
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Identifiant invalide");
  });

  test("nom vide → 400", async () => {
    const res = await request(app)
      .put(`/api/category-update/${randomId()}`)
      .set("Cookie", asRole("admin"))
      .field("name", "   ");
    assert.equal(res.status, 400);
  });

  test("fichier qui n'est pas une image → 400 (au lieu d'être ignoré en silence)", async () => {
    const res = await request(app)
      .put(`/api/category-update/${randomId()}`)
      .set("Cookie", asRole("admin"))
      .field("name", "Chaussures")
      .attach("image", Buffer.from("bonjour"), { filename: "note.txt", contentType: "text/plain" });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /Format d'image non accepté/);
  });

  test("nom trop long → 400", async () => {
    const res = await request(app)
      .put(`/api/category-update/${randomId()}`)
      .set("Cookie", asRole("admin"))
      .field("name", "x".repeat(51));
    assert.equal(res.status, 400);
  });
});

describe("DELETE /api/category/:id", () => {
  test("sans être connecté → 401 (la référence du cours n'avait aucune protection)", async () => {
    const res = await request(app).delete(`/api/category/${randomId()}`);
    assert.equal(res.status, 401);
  });

  test("un vendeur ne peut pas supprimer une catégorie → 403", async () => {
    const res = await request(app).delete(`/api/category/${randomId()}`).set("Cookie", asRole("seller"));
    assert.equal(res.status, 403);
  });

  test("identifiant mal formé → 400 (faisait planter le serveur de la référence)", async () => {
    const res = await request(app).delete("/api/category/abc").set("Cookie", asRole("admin"));
    assert.equal(res.status, 400);
  });

  // « Catégorie utilisée par des produits → 409 » : testé avec une vraie base
  // dans product.test.js (describe « Catégories utilisées »).
});

describe("Utilitaires", () => {
  test("slugify normalise accents, casse et ponctuation", () => {
    assert.equal(slugify("Chaussures d'Été !"), "chaussures-d-ete");
    assert.equal(slugify("  T-Shirt  "), "t-shirt");
    assert.equal(slugify("!!!"), "");
  });

  test("publicIdFromUrl retrouve l'identifiant Cloudinary d'une ancienne image", () => {
    assert.equal(
      publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/v1712345/categorys/abc123.jpg"),
      "categorys/abc123"
    );
    assert.equal(publicIdFromUrl("https://res.cloudinary.com/demo/image/upload/categorys/x.png"), "categorys/x");
    assert.equal(publicIdFromUrl("pas-une-url"), null);
    assert.equal(publicIdFromUrl(undefined), null);
  });
});
