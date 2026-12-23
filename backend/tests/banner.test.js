// Tests des bannières de l'accueil (vendeurs proposent, admin valide), du plan
// du site, du cache des données publiques et de la compression.
// 1. Sans base : session (401), rôle (403), identifiants et validation (400).
// 2. Avec une base MongoDB en mémoire : cycle de validation, révisions,
//    limites, diffusion programmée, visibilité sur la vitrine.
// Cloudinary est simulé : aucun appel réseau, aucune image réelle.
const { asRole, cookieFor, randomId } = require("./helpers");
const { test, describe, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("../utiles/cloudinary");
let uploadCount = 0;
const uploads = [];
const destroyed = [];
// Simulés AVANT de charger l'application : les services récupèrent ces fonctions au chargement.
mock.method(cloudinary, "uploadImage", async (filepath, folder, options) => {
  uploadCount += 1;
  const publicId = `${folder}/fake-${uploadCount}`;
  uploads.push({ folder, options, publicId });
  return { url: `https://res.cloudinary.com/test/image/upload/${publicId}.png`, publicId };
});
mock.method(cloudinary, "destroyImage", async (publicId) => {
  destroyed.push(publicId);
});

const request = require("supertest");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const sellerModel = require("../models/sellerModel");
const adminModel = require("../models/adminModel");
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");
const bannerModel = require("../models/bannerModel");
const { toWindow } = require("../services/banners");
const { todayIn, addDays } = require("../utiles/zonedDates");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

const today = () => todayIn("Africa/Abidjan");

// Requête multipart (champs + image facultative).
const multipart = (method, url, cookie, fields, withImage = true) => {
  let req = request(app)[method](url).set("Cookie", cookie);
  for (const [key, value] of Object.entries(fields)) req = req.field(key, value);
  if (withImage) req = req.attach("image", PNG, { filename: "banniere.png", contentType: "image/png" });
  return req;
};

// ---------------------------------------------------------------------------
describe("Bannières : contrôles sans base de données", () => {
  test("liste vendeur sans être connecté → 401", async () => {
    const res = await request(app).get("/api/seller/banners");
    assert.equal(res.status, 401);
  });

  test("un admin n'accède pas aux bannières vendeur → 403", async () => {
    const res = await request(app).get("/api/seller/banners").set("Cookie", asRole("admin"));
    assert.equal(res.status, 403);
  });

  test("un vendeur n'accède pas à la validation → 403", async () => {
    for (const [method, url] of [
      ["get", "/api/admin/banners"],
      ["post", `/api/admin/banners/${randomId()}/approve`],
      ["delete", `/api/admin/banners/${randomId()}`],
    ]) {
      const res = await request(app)[method](url).set("Cookie", asRole("seller"));
      assert.equal(res.status, 403, `${method} ${url}`);
    }
  });

  test("identifiant de bannière mal formé → 400", async () => {
    const res = await request(app).delete("/api/seller/banners/abc").set("Cookie", asRole("seller"));
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Identifiant invalide");
  });

  test("filtre de statut inconnu → 400", async () => {
    const res = await request(app).get("/api/admin/banners?status=online").set("Cookie", asRole("admin"));
    assert.equal(res.status, 400);
  });

  const approve = (body) =>
    request(app).post(`/api/admin/banners/${randomId()}/approve`).set("Cookie", asRole("admin")).send(body);

  const invalid = [
    ["révision manquante", {}, /Révision manquante/],
    ["ordre décimal", { revision: 1, position: 1.5 }, /ordre/],
    ["ordre hors bornes", { revision: 1, position: 1000 }, /entre 0 et 999/],
    ["date impossible", { revision: 1, startsOn: "2026-02-30" }, /Date de début : date invalide/],
    ["fin avant le début", { revision: 1, startsOn: addDays(today(), 5), endsOn: addDays(today(), 2) }, /suivre la date de début/],
    ["fin déjà passée", { revision: 1, endsOn: addDays(today(), -1) }, /déjà passée/],
    ["diffusion de plus d'un an", { revision: 1, startsOn: today(), endsOn: addDays(today(), 400) }, /un an maximum/],
    ["opérateur MongoDB", { revision: { $gt: 0 } }, /Révision/],
  ];
  for (const [label, body, message] of invalid) {
    test(`approbation : ${label} → 400`, async () => {
      const res = await approve(body);
      assert.equal(res.status, 400);
      assert.match(res.body.error, message);
    });
  }

  test("refus sans motif suffisant → 400", async () => {
    const res = await request(app)
      .post(`/api/admin/banners/${randomId()}/reject`)
      .set("Cookie", asRole("admin"))
      .send({ reason: "non" });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /motif/);
  });

  test("fenêtre de diffusion calculée dans le fuseau, heure d'été comprise", () => {
    // Paris passe à l'heure d'été le dimanche 29 mars 2026 : la journée dure 23 h.
    const { startsAt, endsAt } = toWindow({ startsOn: "2026-03-29", endsOn: "2026-03-29" }, "Europe/Paris");
    assert.equal(startsAt.toISOString(), "2026-03-28T23:00:00.000Z");
    assert.equal(endsAt.toISOString(), "2026-03-29T22:00:00.000Z");
    assert.deepEqual(toWindow({ startsOn: null, endsOn: null }), { startsAt: null, endsAt: null });
  });
});

// ---------------------------------------------------------------------------
describe("Bannières : cycle complet (MongoDB en mémoire)", () => {
  let admin;
  let shop; // vendeur actif avec boutique
  let other; // autre vendeur actif
  let pendingSeller;
  let shoes;
  let product; // produit de `shop`
  let otherProduct; // produit de `other`

  let counter = 0;
  const makeProduct = (owner, category) => {
    counter += 1;
    return productModel.create({
      sellerId: owner._id,
      categoryId: category._id,
      name: `Produit ${counter}`,
      slug: `produit-${counter}-abcdef${String(counter).padStart(2, "0")}`,
      brand: "Marque",
      price: 10000,
      stock: 5,
      description: "Description du produit.",
      images: [{ url: `https://res.cloudinary.com/test/p${counter}.png`, publicId: `products/p${counter}` }],
    });
  };

  const activeSeller = (email, shopName) =>
    sellerModel.create({
      name: "Vendeur",
      email,
      password: "hash",
      method: "manual",
      status: "active",
      shopInfo: { shopName, region: "Lagunes", city: "Abidjan", commune: "Cocody" },
      shopSlug: shopName.toLowerCase().replace(/\s+/g, "-"),
    });

  const propose = (seller, fields = {}, withImage = true) =>
    multipart(
      "post",
      "/api/seller/banners",
      cookieFor(seller),
      { title: "Soldes d'été", productId: String(product._id), ...fields },
      withImage
    );

  const adminPost = (url, body) => request(app).post(url).set("Cookie", cookieFor(admin)).send(body);
  const approveBanner = (banner, body = {}) =>
    adminPost(`/api/admin/banners/${banner._id}/approve`, { revision: banner.revision, ...body });
  const publicList = async () => (await request(app).get("/api/home/banners")).body.banners;

  before(startDb);
  after(stopDb);

  beforeEach(async () => {
    await clearDb();
    uploads.length = 0;
    destroyed.length = 0;
    admin = await adminModel.create({ name: "Admin", email: "admin@test.com", password: "x", image: "a.png" });
    shop = await activeSeller("shop@test.com", "Ma Boutique");
    other = await activeSeller("other@test.com", "Autre Boutique");
    pendingSeller = await sellerModel.create({ name: "Attente", email: "p@test.com", password: "hash", method: "manual" });
    shoes = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "https://x/c.png" });
    product = await makeProduct(shop, shoes);
    otherProduct = await makeProduct(other, shoes);
  });

  test("un vendeur en attente ne peut pas proposer de bannière → 403", async () => {
    const res = await propose(pendingSeller);
    assert.equal(res.status, 403);
    assert.equal(uploads.length, 0);
  });

  test("proposition : en attente, image recadrée dans le dossier banners, sans identifiant Cloudinary", async () => {
    const res = await propose(shop);
    assert.equal(res.status, 201);
    assert.equal(res.body.banner.status, "pending");
    assert.equal(res.body.banner.revision, 1);
    assert.equal(res.body.banner.target.productId.slug, product.slug);
    assert.match(res.body.banner.imageUrl, /banners\/fake-/);
    assert.ok(!JSON.stringify(res.body).includes("publicId"));
    assert.equal(uploads[0].folder, "banners");
    assert.deepEqual(uploads[0].options.transformation[0], { width: 1600, height: 600, crop: "fill", gravity: "auto" });
    // Pas encore sur la vitrine.
    assert.deepEqual(await publicList(), []);
  });

  test("proposition refusée : sans image, produit d'un autre vendeur, titre trop court", async () => {
    let res = await propose(shop, {}, false);
    assert.equal(res.status, 400);
    assert.match(res.body.error, /image est obligatoire/);

    res = await propose(shop, { productId: String(otherProduct._id) });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Produit introuvable parmi les vôtres");

    res = await propose(shop, { title: "Go" });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /titre/);

    assert.equal(uploads.length, 0, "aucune image envoyée pour une proposition refusée");
    assert.equal(await bannerModel.countDocuments(), 0);
  });

  test("3 propositions ouvertes au plus ; une bannière refusée libère une place", async () => {
    const created = [];
    for (let i = 0; i < 3; i += 1) created.push((await propose(shop)).body.banner);
    let res = await propose(shop);
    assert.equal(res.status, 409);
    assert.match(res.body.error, /3 bannières au plus/);

    res = await adminPost(`/api/admin/banners/${created[0]._id}/reject`, { reason: "Image floue, merci" });
    assert.equal(res.status, 200);
    res = await propose(shop);
    assert.equal(res.status, 201);

    const list = await request(app).get("/api/seller/banners").set("Cookie", cookieFor(shop));
    assert.equal(list.body.banners.length, 4);
    assert.equal(list.body.open, 3);
    assert.equal(list.body.openMax, 3);
  });

  test("approbation : diffusée sur la vitrine avec le slug du produit, ordre et dates enregistrés", async () => {
    const banner = (await propose(shop)).body.banner;
    const res = await approveBanner(banner, { position: 5, endsOn: today() });
    assert.equal(res.status, 200);
    assert.equal(res.body.banner.status, "approved");
    assert.equal(res.body.banner.position, 5);
    assert.equal(res.body.banner.endsOn, today());
    assert.equal(res.body.banner.startsOn, null);
    assert.equal(res.body.banner.diffusion, "live");
    assert.equal(res.body.banner.reviewedBy.name, "Admin");

    const banners = await publicList();
    assert.equal(banners.length, 1);
    assert.deepEqual(banners[0].target, { kind: "product", slug: product.slug });
    assert.equal(banners[0].title, "Soldes d'été");
    assert.ok(!("sellerId" in banners[0]) && !("status" in banners[0]));

    // Une seconde approbation est refusée.
    const again = await approveBanner(banner);
    assert.equal(again.status, 409);
    assert.equal(again.body.error, "Cette bannière a déjà été traitée");
  });

  test("une modification du vendeur repasse en validation ; l'ancienne révision ne peut plus être approuvée", async () => {
    const banner = (await propose(shop)).body.banner;
    await approveBanner(banner);
    assert.equal((await publicList()).length, 1);

    // Le vendeur remplace l'image : nouvelle révision, retirée de la vitrine.
    const res = await multipart("put", `/api/seller/banners/${banner._id}`, cookieFor(shop), {
      title: "Soldes d'été",
      productId: String(product._id),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.banner.status, "pending");
    assert.equal(res.body.banner.revision, 2);
    assert.deepEqual(await publicList(), []);
    assert.ok(destroyed.includes(uploads[0].publicId), "l'ancienne image est supprimée");

    // L'admin avait la révision 1 à l'écran.
    const stale = await approveBanner(banner);
    assert.equal(stale.status, 409);
    assert.match(stale.body.error, /modifié la bannière entre-temps/);

    const ok = await approveBanner(res.body.banner);
    assert.equal(ok.status, 200);
    assert.equal((await publicList()).length, 1);
  });

  test("modification sans changement : rien n'est renvoyé en validation", async () => {
    const banner = (await propose(shop)).body.banner;
    await approveBanner(banner);
    const res = await multipart(
      "put",
      `/api/seller/banners/${banner._id}`,
      cookieFor(shop),
      { title: "Soldes d'été", productId: String(product._id) },
      false
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.message, "Aucune modification");
    assert.equal(res.body.banner.status, "approved");
    assert.equal(res.body.banner.revision, 1);
  });

  test("refus : motif visible du vendeur, bannière diffusée retirée, nouvelle soumission possible", async () => {
    const banner = (await propose(shop)).body.banner;
    await approveBanner(banner);
    let res = await adminPost(`/api/admin/banners/${banner._id}/reject`, { reason: "Produit en rupture" });
    assert.equal(res.status, 200);
    assert.deepEqual(await publicList(), []);

    const list = await request(app).get("/api/seller/banners").set("Cookie", cookieFor(shop));
    assert.equal(list.body.banners[0].status, "rejected");
    assert.equal(list.body.banners[0].rejectionReason, "Produit en rupture");

    res = await adminPost(`/api/admin/banners/${banner._id}/reject`, { reason: "Encore une fois" });
    assert.equal(res.status, 409);

    // Le vendeur corrige : la bannière repart en validation, motif effacé.
    res = await multipart(
      "put",
      `/api/seller/banners/${banner._id}`,
      cookieFor(shop),
      { title: "Nouveau titre", productId: String(product._id) },
      false
    );
    assert.equal(res.body.banner.status, "pending");
    assert.equal(res.body.banner.rejectionReason, undefined);
  });

  test("un vendeur ne touche pas aux bannières d'un autre → 404", async () => {
    const banner = (await propose(shop)).body.banner;
    let res = await request(app).delete(`/api/seller/banners/${banner._id}`).set("Cookie", cookieFor(other));
    assert.equal(res.status, 404);
    res = await multipart("put", `/api/seller/banners/${banner._id}`, cookieFor(other), {
      title: "Piratage",
      productId: String(otherProduct._id),
    });
    assert.equal(res.status, 404);
    const list = await request(app).get("/api/seller/banners").set("Cookie", cookieFor(other));
    assert.equal(list.body.banners.length, 0);
  });

  test("suppression par le vendeur : image supprimée", async () => {
    const banner = (await propose(shop)).body.banner;
    const res = await request(app).delete(`/api/seller/banners/${banner._id}`).set("Cookie", cookieFor(shop));
    assert.equal(res.status, 200);
    assert.equal(await bannerModel.countDocuments(), 0);
    assert.deepEqual(destroyed, [uploads[0].publicId]);
  });

  test("diffusion programmée : invisible avant sa date, puis visible", async () => {
    const banner = (await propose(shop)).body.banner;
    const res = await approveBanner(banner, { startsOn: addDays(today(), 3) });
    assert.equal(res.body.banner.diffusion, "scheduled");
    assert.deepEqual(await publicList(), []);

    // Simule le jour J en avançant la date de début dans le passé.
    await bannerModel.updateOne({ _id: banner._id }, { $set: { startsAt: new Date(Date.now() - 1000) } });
    assert.equal((await publicList()).length, 1);

    // Fin dépassée : retirée.
    await bannerModel.updateOne({ _id: banner._id }, { $set: { endsAt: new Date(Date.now() - 1000) } });
    assert.deepEqual(await publicList(), []);
    const list = await request(app).get("/api/admin/banners?status=approved").set("Cookie", cookieFor(admin));
    assert.equal(list.body.banners[0].diffusion, "ended");
  });

  test("programmation : seulement une bannière approuvée", async () => {
    const banner = (await propose(shop)).body.banner;
    const url = `/api/admin/banners/${banner._id}/schedule`;
    let res = await request(app).put(url).set("Cookie", cookieFor(admin)).send({ position: 3 });
    assert.equal(res.status, 409);
    await approveBanner(banner);
    res = await request(app).put(url).set("Cookie", cookieFor(admin)).send({ position: 3, endsOn: today() });
    assert.equal(res.status, 200);
    assert.equal(res.body.banner.position, 3);
    assert.equal(res.body.banner.endsOn, today());
  });

  test("vitrine : vendeur suspendu masqué, produit supprimé emporte ses bannières", async () => {
    const banner = (await propose(shop)).body.banner;
    await approveBanner(banner);
    assert.equal((await publicList()).length, 1);

    await sellerModel.updateOne({ _id: shop._id }, { $set: { status: "deactive" } });
    assert.deepEqual(await publicList(), []);
    await sellerModel.updateOne({ _id: shop._id }, { $set: { status: "active" } });

    const res = await request(app).delete(`/api/product/${product._id}`).set("Cookie", cookieFor(shop));
    assert.equal(res.status, 200);
    assert.equal(await bannerModel.countDocuments(), 0);
    assert.ok(destroyed.includes(uploads[0].publicId));
  });

  test("bannières de l'admin : catégorie et catalogue, diffusées sans validation, dans l'ordre", async () => {
    const add = (fields) => multipart("post", "/api/admin/banners", cookieFor(admin), fields);
    let res = await add({ title: "Tout le catalogue", targetKind: "catalog", position: "20" });
    assert.equal(res.status, 201);
    assert.equal(res.body.banner.status, "approved");
    res = await add({ title: "Nouvelles chaussures", targetKind: "category", categoryId: String(shoes._id), position: "10" });
    assert.equal(res.status, 201);

    res = await add({ title: "Sans catégorie", targetKind: "category" });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /catégorie/);
    res = await add({ title: "Catégorie inconnue", targetKind: "category", categoryId: randomId() });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Catégorie introuvable");
    res = await add({ title: "Lien externe", targetKind: "url" });
    assert.equal(res.status, 400);

    const banners = await publicList();
    assert.deepEqual(
      banners.map((b) => b.target),
      [
        { kind: "category", slug: "chaussures" },
        { kind: "catalog", slug: null },
      ]
    );

    // Catégorie supprimée : la bannière disparaît de la vitrine.
    await categoryModel.deleteOne({ _id: shoes._id });
    assert.deepEqual((await publicList()).map((b) => b.target.kind), ["catalog"]);
  });

  test("l'admin modifie ses bannières, pas celles des vendeurs ; il peut supprimer toute bannière", async () => {
    const own = (await multipart("post", "/api/admin/banners", cookieFor(admin), { title: "Catalogue", targetKind: "catalog" }))
      .body.banner;
    let res = await multipart(
      "put",
      `/api/admin/banners/${own._id}`,
      cookieFor(admin),
      { title: "Produit vedette", targetKind: "product", productId: String(otherProduct._id), position: "1" },
      false
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.banner.title, "Produit vedette");
    assert.equal(res.body.banner.target.productId.slug, otherProduct.slug);
    assert.equal(destroyed.length, 0, "image conservée quand aucune n'est envoyée");

    const sellerBanner = (await propose(shop)).body.banner;
    res = await multipart("put", `/api/admin/banners/${sellerBanner._id}`, cookieFor(admin), {
      title: "Changement",
      targetKind: "catalog",
    });
    assert.equal(res.status, 403);

    res = await adminPost(`/api/admin/banners/${own._id}/reject`, { reason: "Pas pour moi" });
    assert.equal(res.status, 409);

    res = await request(app).delete(`/api/admin/banners/${sellerBanner._id}`).set("Cookie", cookieFor(admin));
    assert.equal(res.status, 200);
    assert.ok(destroyed.includes(sellerBanner.imageUrl.match(/(banners\/fake-\d+)/)[1]));
  });

  test("liste admin : filtre, compteurs par statut, vendeur, sans identifiant Cloudinary", async () => {
    const a = (await propose(shop)).body.banner;
    await propose(shop);
    await approveBanner(a);
    const res = await request(app).get("/api/admin/banners?status=pending").set("Cookie", cookieFor(admin));
    assert.equal(res.status, 200);
    assert.equal(res.body.totalBanner, 1);
    assert.deepEqual(res.body.counts, { pending: 1, approved: 1, rejected: 0 });
    assert.equal(res.body.banners[0].sellerId.shopInfo.shopName, "Ma Boutique");
    assert.ok(!JSON.stringify(res.body).includes("publicId"));
    assert.ok(!JSON.stringify(res.body).includes("password"));
  });

  test("vitrine : 6 bannières au plus, données publiques mises en cache", async () => {
    for (let i = 0; i < 8; i += 1) {
      await multipart("post", "/api/admin/banners", cookieFor(admin), { title: `Bannière ${i}`, targetKind: "catalog", position: String(i) });
    }
    const res = await request(app).get("/api/home/banners");
    assert.equal(res.body.banners.length, 6);
    assert.deepEqual(
      res.body.banners.map((b) => b.title),
      ["Bannière 0", "Bannière 1", "Bannière 2", "Bannière 3", "Bannière 4", "Bannière 5"]
    );
    assert.match(res.headers["cache-control"], /^public, max-age=60/);
    const categories = await request(app).get("/api/home/categories");
    assert.match(categories.headers["cache-control"], /^public, max-age=300/);
  });

  test("plan du site : accueil, catégories et produits des vendeurs visibles seulement, compressé", async () => {
    for (let i = 0; i < 20; i += 1) await makeProduct(shop, shoes);
    await sellerModel.updateOne({ _id: other._id }, { $set: { status: "deactive" } });

    const res = await request(app).get("/api/sitemap.xml").set("Accept-Encoding", "gzip");
    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"], /application\/xml/);
    assert.equal(res.headers["content-encoding"], "gzip");
    const xml = res.text;
    assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
    assert.ok(xml.includes("<loc>http://localhost:3001/</loc>"));
    assert.ok(xml.includes("<loc>http://localhost:3001/shop?category=chaussures</loc>"));
    assert.ok(xml.includes(`<loc>http://localhost:3001/product/${product.slug}</loc>`));
    assert.ok(!xml.includes(otherProduct.slug), "produit d'un vendeur suspendu absent");
    assert.equal((xml.match(/<url>/g) || []).length, 2 + 1 + 21);
  });
});
