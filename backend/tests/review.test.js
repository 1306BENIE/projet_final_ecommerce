// Tests des avis clients : achat vérifié, un avis par client et par produit,
// note moyenne recalculée, modération par l'administrateur.
const { customerCookie, cookieFor, asRole, randomId } = require("./helpers");

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const customerModel = require("../models/customerModel");
const sellerModel = require("../models/sellerModel");
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");
const orderModel = require("../models/orderModel");
const reviewModel = require("../models/reviewModel");

before(startDb);
after(stopDb);

const ADDRESS = {
  fullName: "Awa Koné",
  phone: "+225 07 00 00 00 00",
  address: "Rue des Jardins, villa 12",
  city: "Abidjan",
  region: "Lagunes",
};
const COMMENT = "Très bon produit, je recommande.";

describe("Avis clients", () => {
  let shop;
  let hidden;
  let category;
  let awa;
  let bob;
  let cara;
  let item;
  let counter = 0;

  const seller = (email, overrides = {}) =>
    sellerModel.create({
      name: "Vendeur",
      email,
      password: "hash",
      method: "manually",
      status: "active",
      shopInfo: { shopName: email, region: "Lagunes", city: "Abidjan", commune: "Cocody" },
      shopSlug: email.split("@")[0],
      ...overrides,
    });

  const product = (owner) => {
    counter += 1;
    return productModel.create({
      sellerId: owner._id,
      categoryId: category._id,
      name: `Produit ${counter}`,
      slug: `produit-${counter}-abcdef${String(counter).padStart(2, "0")}`,
      brand: "Marque",
      price: 10000,
      discount: 0,
      stock: 5,
      description: "Description du produit.",
      images: [{ url: `https://res.cloudinary.com/test/p${counter}.png`, publicId: `products/p${counter}` }],
    });
  };

  // Commande (payée par défaut) contenant ce produit.
  const purchase = (customer, p, status = "paid") => {
    const line = { productId: p._id, name: p.name, slug: p.slug, image: p.images[0].url, unitPrice: 10000, quantity: 1, lineTotal: 10000 };
    return orderModel.create({
      customerId: customer._id,
      status,
      shops: [{ sellerId: p.sellerId, shopName: "Boutique", items: [line], subtotal: 10000, shippingFee: 500, total: 10500 }],
      currency: "eur",
      subtotal: 10000,
      shippingFee: 500,
      total: 10500,
      shippingAddress: ADDRESS,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      ...(status === "paid" && { payment: { sessionId: `cs_${randomId()}`, paidAt: new Date() } }),
      ...(status === "cancelled" && { cancelledAt: new Date(), cancelReason: "customer" }),
    });
  };

  const as = (customer) => {
    const cookie = customerCookie(customer);
    return {
      get: (url) => request(app).get(`/api${url}`).set("Cookie", cookie),
      put: (url, body) => request(app).put(`/api${url}`).set("Cookie", cookie).send(body),
      delete: (url) => request(app).delete(`/api${url}`).set("Cookie", cookie),
    };
  };
  const review = (customer, p, rating, comment = COMMENT) => as(customer).put(`/customer/reviews/${p._id}`, { rating, comment });
  const publicReviews = (p, query = "") => request(app).get(`/api/home/products/${p._id}/reviews${query}`);
  const stored = async (p) => productModel.findById(p._id).lean();

  beforeEach(async () => {
    await clearDb();
    category = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "https://x/c.png" });
    shop = await seller("shop@test.com");
    hidden = await seller("hidden@test.com", { status: "deactive" });
    [awa, bob, cara] = await customerModel.create([
      { name: "Awa", email: "awa@test.com", password: "x", method: "manually" },
      { name: "Bob", email: "bob@test.com", password: "x", method: "manually" },
      { name: "Cara", email: "cara@test.com", password: "x", method: "manually" },
    ]);
    item = await product(shop);
  });

  // ---------------------------------------------------------------------------
  test("routes client : 401 sans session client (une session vendeur ne suffit pas)", async () => {
    const url = `/api/customer/reviews/${item._id}`;
    for (const method of ["get", "put", "delete"]) {
      assert.equal((await request(app)[method](url)).status, 401, method);
      assert.equal((await request(app)[method](url).set("Cookie", cookieFor(shop))).status, 401, method);
    }
  });

  test("identifiant mal formé → 400 ; produit inconnu ou vendeur non visible → 404", async () => {
    assert.equal((await request(app).get("/api/home/products/abc/reviews")).status, 400);
    assert.equal((await as(awa).put("/customer/reviews/abc", { rating: 5, comment: COMMENT })).status, 400);

    const hiddenItem = await product(hidden);
    await purchase(awa, hiddenItem);
    assert.equal((await publicReviews({ _id: randomId() })).status, 404);
    assert.equal((await publicReviews(hiddenItem)).status, 404);
    assert.equal((await review(awa, { _id: randomId() }, 5)).status, 404);
    assert.equal((await review(awa, hiddenItem, 5)).status, 404);
  });

  test("achat vérifié : sans commande payée → 403 (en attente ou annulée ne comptent pas)", async () => {
    let res = await review(awa, item, 5);
    assert.equal(res.status, 403);
    assert.match(res.body.error, /acheté/);

    await purchase(awa, item, "pending_payment");
    await purchase(bob, item, "cancelled");
    assert.equal((await review(awa, item, 5)).status, 403);
    assert.equal((await review(bob, item, 5)).status, 403);

    res = await as(awa).get(`/customer/reviews/${item._id}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { review: null, canReview: false });
    assert.equal(await reviewModel.countDocuments(), 0);
  });

  test("validation : note entière de 1 à 5, commentaire de 10 à 1000 caractères", async () => {
    await purchase(awa, item);
    for (const body of [
      { rating: 0, comment: COMMENT },
      { rating: 6, comment: COMMENT },
      { rating: 3.5, comment: COMMENT },
      { rating: "5", comment: COMMENT },
      { comment: COMMENT },
      { rating: 4, comment: "   Bof bof.   " }, // 8 caractères une fois nettoyé
      { rating: 4, comment: "x".repeat(1001) },
      { rating: 4 },
    ]) {
      const res = await as(awa).put(`/customer/reviews/${item._id}`, body);
      assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60));
    }
    assert.equal(await reviewModel.countDocuments(), 0);
  });

  test("création (201) puis modification (200) : un seul avis par client et par produit", async () => {
    await purchase(awa, item);
    let res = await review(awa, item, 3, "  Correct, sans plus pour le prix.  ");
    assert.equal(res.status, 201);
    assert.equal(res.body.review.rating, 3);
    assert.equal(res.body.review.comment, "Correct, sans plus pour le prix.");
    assert.equal(res.body.review.authorName, "Awa");
    assert.equal(res.body.review.customerId, undefined, "pas d'identifiant client exposé");
    assert.equal(res.body.summary.average, 3);

    res = await as(awa).get(`/customer/reviews/${item._id}`);
    assert.equal(res.body.canReview, true);
    assert.equal(res.body.review.rating, 3);

    res = await review(awa, item, 5);
    assert.equal(res.status, 200);
    assert.equal(res.body.review.rating, 5);
    assert.equal(await reviewModel.countDocuments(), 1);
    const p = await stored(item);
    assert.equal(p.rating, 5);
    assert.equal(p.reviewCount, 1);
  });

  test("moyenne arrondie au dixième, répartition des notes, vitrine à jour", async () => {
    for (const c of [awa, bob, cara]) await purchase(c, item);
    await review(awa, item, 4);
    let res = await review(bob, item, 5);
    assert.equal(res.body.summary.average, 4.5);

    res = await review(cara, item, 4);
    assert.equal(res.body.summary.average, 4.3); // 13 / 3
    assert.equal(res.body.summary.count, 3);
    assert.deepEqual(res.body.summary.distribution, [
      { rating: 5, count: 1 },
      { rating: 4, count: 2 },
      { rating: 3, count: 0 },
      { rating: 2, count: 0 },
      { rating: 1, count: 0 },
    ]);

    const page = await request(app).get(`/api/home/product/${item.slug}`);
    assert.equal(page.status, 200);
    assert.equal(page.body.product.rating, 4.3);
    assert.equal(page.body.product.reviewCount, 3);
  });

  test("liste publique : plus récents d'abord, paginée, sans données privées", async () => {
    for (const c of [awa, bob, cara]) await purchase(c, item);
    await review(awa, item, 4);
    await review(bob, item, 5);
    await review(cara, item, 2);

    let res = await publicReviews(item, "?parPage=2");
    assert.equal(res.status, 200);
    assert.equal(res.body.totalReview, 3);
    assert.deepEqual(res.body.reviews.map((r) => r.authorName), ["Cara", "Bob"]);
    assert.deepEqual(Object.keys(res.body.reviews[0]).sort(), ["_id", "authorName", "comment", "createdAt", "rating", "updatedAt"]);

    res = await publicReviews(item, "?parPage=2&page=2");
    assert.deepEqual(res.body.reviews.map((r) => r.authorName), ["Awa"]);
    assert.equal((await publicReviews(item, "?parPage=21")).status, 400);
    assert.equal((await publicReviews(item, "?page=0")).status, 400);

    res = await publicReviews(await product(shop));
    assert.deepEqual(res.body, { reviews: [], totalReview: 0, summary: res.body.summary });
    assert.equal(res.body.summary.average, 0);
  });

  test("suppression par le client : note recalculée, sans erreur si déjà supprimé", async () => {
    for (const c of [awa, bob]) await purchase(c, item);
    await review(awa, item, 2);
    await review(bob, item, 4);

    let res = await as(awa).delete(`/customer/reviews/${item._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.summary.average, 4);
    let p = await stored(item);
    assert.equal(p.rating, 4);
    assert.equal(p.reviewCount, 1);

    assert.equal((await as(awa).delete(`/customer/reviews/${item._id}`)).status, 200);
    // Un client ne peut pas supprimer l'avis d'un autre : sa requête ne touche que le sien.
    assert.equal((await as(cara).delete(`/customer/reviews/${item._id}`)).status, 200);
    assert.equal(await reviewModel.countDocuments(), 1);

    await as(bob).delete(`/customer/reviews/${item._id}`);
    p = await stored(item);
    assert.equal(p.rating, 0);
    assert.equal(p.reviewCount, 0);
  });

  test("modération admin : liste filtrable, suppression avec recalcul ; vendeur et client refusés", async () => {
    for (const c of [awa, bob]) await purchase(c, item);
    await review(awa, item, 1, "Nul, ne l'achetez pas du tout.");
    await review(bob, item, 5);

    assert.equal((await request(app).get("/api/admin/reviews")).status, 401);
    assert.equal((await request(app).get("/api/admin/reviews").set("Cookie", cookieFor(shop))).status, 403);
    assert.equal((await request(app).get("/api/admin/reviews").set("Cookie", customerCookie(awa))).status, 401);

    let res = await request(app).get("/api/admin/reviews").set("Cookie", asRole("admin"));
    assert.equal(res.status, 200);
    assert.equal(res.body.totalReview, 2);
    assert.equal(res.body.reviews[0].authorName, "Bob");
    assert.equal(res.body.reviews[0].authorEmail, "bob@test.com");
    assert.deepEqual(res.body.reviews[0].product, { _id: String(item._id), name: item.name, slug: item.slug });

    res = await request(app).get("/api/admin/reviews?rating=1").set("Cookie", asRole("admin"));
    assert.equal(res.body.totalReview, 1);
    const bad = res.body.reviews[0]._id;
    assert.equal((await request(app).get("/api/admin/reviews?rating=9").set("Cookie", asRole("admin"))).status, 400);

    assert.equal((await request(app).delete(`/api/admin/reviews/${bad}`).set("Cookie", cookieFor(shop))).status, 403);
    res = await request(app).delete(`/api/admin/reviews/${bad}`).set("Cookie", asRole("admin"));
    assert.equal(res.status, 200);
    const p = await stored(item);
    assert.equal(p.rating, 5);
    assert.equal(p.reviewCount, 1);
    assert.equal((await request(app).delete(`/api/admin/reviews/${bad}`).set("Cookie", asRole("admin"))).status, 404);
    assert.equal((await request(app).delete("/api/admin/reviews/abc").set("Cookie", asRole("admin"))).status, 400);
  });
});
