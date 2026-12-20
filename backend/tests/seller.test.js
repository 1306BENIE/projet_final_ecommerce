// Tests du profil vendeur, de la validation des vendeurs par l'admin et du
// changement de mot de passe. Base MongoDB en mémoire, Cloudinary simulé.
const { asRole, cookieFor, randomId } = require("./helpers");
const { test, describe, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("../utiles/cloudinary");
let uploadCount = 0;
const destroyed = [];
mock.method(cloudinary, "uploadImage", async (filepath, folder) => {
  uploadCount += 1;
  const publicId = `${folder}/fake-${uploadCount}`;
  return { url: `https://res.cloudinary.com/test/image/upload/${publicId}.png`, publicId };
});
mock.method(cloudinary, "destroyImage", async (publicId) => {
  destroyed.push(publicId);
});

const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const sellerModel = require("../models/sellerModel");
const adminModel = require("../models/adminModel");
const categoryModel = require("../models/categoryModel");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);
const PASSWORD = "mot-de-passe-initial";
const SHOP = { shopName: "Chez Ami", region: "Lagunes", city: "Abidjan", commune: "Cocody" };

// ---------------------------------------------------------------------------
describe("Vendeurs : contrôles sans base de données", () => {
  test("liste admin sans être connecté → 401", async () => {
    const res = await request(app).get("/api/admin/sellers?status=pending");
    assert.equal(res.status, 401);
  });

  test("un vendeur ne peut pas lister les vendeurs → 403", async () => {
    const res = await request(app).get("/api/admin/sellers?status=pending").set("Cookie", asRole("seller"));
    assert.equal(res.status, 403);
  });

  test("un vendeur ne peut pas changer un statut, même le sien → 403 (faille de la référence)", async () => {
    const res = await request(app)
      .put(`/api/admin/seller/${randomId()}/status`)
      .set("Cookie", asRole("seller"))
      .send({ status: "active" });
    assert.equal(res.status, 403);
  });

  test("statut inconnu dans la liste → 400", async () => {
    const res = await request(app).get("/api/admin/sellers?status=banni").set("Cookie", asRole("admin"));
    assert.equal(res.status, 400);
  });

  const invalidStatusBodies = [
    ["statut inconnu", { status: "pending" }, /Statut invalide/],
    ["désactivation sans motif", { status: "deactive" }, /motif/],
    ["motif trop court", { status: "deactive", reason: "non" }, /motif/],
    ["motif trop long", { status: "deactive", reason: "x".repeat(301) }, /300/],
  ];
  for (const [label, body, message] of invalidStatusBodies) {
    test(`changement de statut : ${label} → 400`, async () => {
      const res = await request(app)
        .put(`/api/admin/seller/${randomId()}/status`)
        .set("Cookie", asRole("admin"))
        .send(body);
      assert.equal(res.status, 400);
      assert.match(res.body.error, message);
    });
  }

  test("un admin n'a pas de boutique → 403", async () => {
    const res = await request(app).put("/api/seller/shop-info").set("Cookie", asRole("admin")).send(SHOP);
    assert.equal(res.status, 403);
  });

  test("boutique incomplète → 400", async () => {
    const res = await request(app)
      .put("/api/seller/shop-info")
      .set("Cookie", asRole("seller"))
      .send({ ...SHOP, city: "  " });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /ville/);
  });

  test("nouveau mot de passe trop court ou identique → 400", async () => {
    const short = await request(app)
      .put("/api/change-password")
      .set("Cookie", asRole("seller"))
      .send({ oldPassword: "ancien-mdp", newPassword: "court" });
    assert.equal(short.status, 400);

    const same = await request(app)
      .put("/api/change-password")
      .set("Cookie", asRole("seller"))
      .send({ oldPassword: "identique-123", newPassword: "identique-123" });
    assert.equal(same.status, 400);
    assert.match(same.body.error, /différent/);
  });
});

// ---------------------------------------------------------------------------
describe("Vendeurs : avec base de données", () => {
  let admin;
  let pending;
  let other;

  const createSeller = async (email, extra = {}) =>
    sellerModel.create({
      name: email.split("@")[0],
      email,
      password: await bcrypt.hash(PASSWORD, 4),
      method: "manually",
      ...extra,
    });

  before(startDb);
  after(stopDb);

  beforeEach(async () => {
    await clearDb();
    destroyed.length = 0;
    admin = await adminModel.create({
      name: "Admin Test",
      email: "admin@example.com",
      password: await bcrypt.hash(PASSWORD, 4),
      image: "/images/admin.jpg",
    });
    pending = await createSeller("pending@example.com");
    other = await createSeller("other@example.com");
  });

  const asAdmin = () => cookieFor(admin);
  const setStatus = (seller, body) =>
    request(app).put(`/api/admin/seller/${seller._id}/status`).set("Cookie", asAdmin()).send(body);
  const saveShop = (seller, shop = SHOP) =>
    request(app).put("/api/seller/shop-info").set("Cookie", cookieFor(seller)).send(shop);

  describe("Boutique du vendeur", () => {
    test("enregistrement par un vendeur en attente → 200, renvoyé dans /get-user", async () => {
      const res = await saveShop(pending);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.userInfo.shopInfo, SHOP);

      const me = await request(app).get("/api/get-user").set("Cookie", cookieFor(pending));
      assert.equal(me.body.userInfo.shopInfo.shopName, "Chez Ami");
    });

    test("nom de boutique déjà pris (casse et accents ignorés) → 409", async () => {
      await saveShop(pending);
      const res = await saveShop(other, { ...SHOP, shopName: "  chez-ÀMI " });
      assert.equal(res.status, 409);
    });

    test("le vendeur peut réenregistrer sa boutique sous le même nom", async () => {
      await saveShop(pending);
      const res = await saveShop(pending, { ...SHOP, city: "Bouaké" });
      assert.equal(res.status, 200);
      assert.equal(res.body.userInfo.shopInfo.city, "Bouaké");
    });

    test("un champ en trop (status) est ignoré : un vendeur ne s'active pas via son profil", async () => {
      const res = await saveShop(pending, { ...SHOP, status: "active" });
      assert.equal(res.status, 200);
      assert.equal((await sellerModel.findById(pending._id)).status, "pending");
    });
  });

  describe("Photo de profil", () => {
    const upload = (seller) =>
      request(app)
        .put("/api/seller/profile-image")
        .set("Cookie", cookieFor(seller))
        .attach("image", PNG, { filename: "moi.png", contentType: "image/png" });

    test("remplacer la photo supprime l'ancienne de Cloudinary", async () => {
      const first = await upload(pending);
      assert.equal(first.status, 200);
      assert.match(first.body.userInfo.image, /^https:\/\//);
      assert.deepEqual(destroyed, []);

      const second = await upload(pending);
      assert.equal(second.status, 200);
      assert.deepEqual(destroyed, ["profile/fake-" + (uploadCount - 1)]);
    });

    test("fichier qui n'est pas une image → 400", async () => {
      const res = await request(app)
        .put("/api/seller/profile-image")
        .set("Cookie", cookieFor(pending))
        .attach("image", Buffer.from("x"), { filename: "x.txt", contentType: "text/plain" });
      assert.equal(res.status, 400);
    });

    test("sans fichier → 400", async () => {
      const res = await request(app).put("/api/seller/profile-image").set("Cookie", cookieFor(pending));
      assert.equal(res.status, 400);
    });
  });

  describe("Validation par l'admin", () => {
    test("liste filtrée par statut, recherche sur le nom de boutique", async () => {
      await saveShop(pending);
      await createSeller("actif@example.com", { status: "active" });

      const res = await request(app).get("/api/admin/sellers?status=pending").set("Cookie", asAdmin());
      assert.equal(res.status, 200);
      assert.equal(res.body.totalSeller, 2);
      assert.ok(res.body.sellers.every((s) => s.status === "pending" && s.password === undefined));

      const search = await request(app)
        .get("/api/admin/sellers?status=pending&searchValue=chez")
        .set("Cookie", asAdmin());
      assert.deepEqual(search.body.sellers.map((s) => s.email), ["pending@example.com"]);
    });

    test("activation impossible tant que la boutique n'est pas renseignée → 409", async () => {
      const res = await setStatus(pending, { status: "active" });
      assert.equal(res.status, 409);
      assert.match(res.body.error, /boutique/);
    });

    test("activation → 200, traçabilité (date, admin), pas de mot de passe renvoyé", async () => {
      await saveShop(pending);
      const res = await setStatus(pending, { status: "active" });
      assert.equal(res.status, 200);
      assert.equal(res.body.seller.status, "active");
      assert.equal(res.body.seller.statusUpdatedBy.name, "Admin Test");
      assert.ok(res.body.seller.statusUpdatedAt);
      assert.equal(res.body.seller.password, undefined);
      assert.equal(res.body.seller.productCount, 0);
    });

    test("même statut deux fois → 409", async () => {
      await saveShop(pending);
      await setStatus(pending, { status: "active" });
      const again = await setStatus(pending, { status: "active" });
      assert.equal(again.status, 409);
    });

    test("désactivation : motif visible par le vendeur, accès aux produits coupé immédiatement", async () => {
      await saveShop(pending);
      await setStatus(pending, { status: "active" });
      const category = await categoryModel.create({ name: "Sacs", slug: "sacs", image: "x" });

      const res = await setStatus(pending, { status: "deactive", reason: "Documents manquants" });
      assert.equal(res.status, 200);

      const me = await request(app).get("/api/get-user").set("Cookie", cookieFor(pending));
      assert.equal(me.body.userInfo.status, "deactive");
      assert.equal(me.body.userInfo.statusReason, "Documents manquants");

      // Son jeton est toujours valide, mais le statut est relu en base à chaque écriture.
      const add = await request(app)
        .post("/api/product-add")
        .set("Cookie", cookieFor(pending))
        .field({
          name: "Sac",
          brand: "X",
          categoryId: String(category._id),
          description: "d",
          price: "100",
          stock: "1",
        })
        .attach("images", PNG, { filename: "p.png", contentType: "image/png" });
      assert.equal(add.status, 403);
    });

    test("réactivation : l'ancien motif est effacé", async () => {
      await saveShop(pending);
      await setStatus(pending, { status: "deactive", reason: "Boutique en double" });
      const res = await setStatus(pending, { status: "active" });
      assert.equal(res.status, 200);
      assert.equal(res.body.seller.statusReason, undefined);
    });

    test("vendeur inconnu → 404", async () => {
      const detail = await request(app).get(`/api/admin/seller/${randomId()}`).set("Cookie", asAdmin());
      assert.equal(detail.status, 404);
      const update = await request(app)
        .put(`/api/admin/seller/${randomId()}/status`)
        .set("Cookie", asAdmin())
        .send({ status: "active" });
      assert.equal(update.status, 404);
    });
  });

  describe("Changement de mot de passe", () => {
    test("ancien mot de passe faux → 400, rien ne change", async () => {
      const res = await request(app)
        .put("/api/change-password")
        .set("Cookie", cookieFor(pending))
        .send({ oldPassword: "mauvais-mdp", newPassword: "nouveau-mot-de-passe" });
      assert.equal(res.status, 400);
      const login = await request(app).post("/api/seller-login").send({ email: pending.email, password: PASSWORD });
      assert.equal(login.status, 200);
    });

    test("vendeur : le nouveau mot de passe remplace l'ancien", async () => {
      const res = await request(app)
        .put("/api/change-password")
        .set("Cookie", cookieFor(pending))
        .send({ oldPassword: PASSWORD, newPassword: "nouveau-mot-de-passe" });
      assert.equal(res.status, 200);
      assert.match(res.headers["set-cookie"][0], /accessToken=/);

      const oldLogin = await request(app).post("/api/seller-login").send({ email: pending.email, password: PASSWORD });
      assert.equal(oldLogin.status, 401);
      const newLogin = await request(app)
        .post("/api/seller-login")
        .send({ email: pending.email, password: "nouveau-mot-de-passe" });
      assert.equal(newLogin.status, 200);
    });

    test("le mot de passe d'un autre compte ne peut pas être visé (aucun email accepté)", async () => {
      const res = await request(app)
        .put("/api/change-password")
        .set("Cookie", cookieFor(pending))
        .send({ email: other.email, oldPassword: PASSWORD, newPassword: "pirate-mot-de-passe" });
      assert.equal(res.status, 200); // c'est le mot de passe de « pending » qui change
      const otherLogin = await request(app).post("/api/seller-login").send({ email: other.email, password: PASSWORD });
      assert.equal(otherLogin.status, 200);
    });

    test("admin : changement de mot de passe", async () => {
      const res = await request(app)
        .put("/api/change-password")
        .set("Cookie", asAdmin())
        .send({ oldPassword: PASSWORD, newPassword: "admin-nouveau-mdp" });
      assert.equal(res.status, 200);
      const login = await request(app)
        .post("/api/admin-login")
        .send({ email: admin.email, password: "admin-nouveau-mdp" });
      assert.equal(login.status, 200);
    });
  });
});
