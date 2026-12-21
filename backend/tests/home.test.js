// Tests de la vitrine publique (/api/home/*).
// 1. Sans base : validation des paramètres d'URL (400).
// 2. Avec une base MongoDB en mémoire : visibilité (vendeurs actifs avec
//    boutique uniquement), filtres, tris, pagination, fiche produit, et
//    absence de données internes dans les réponses.
require("./helpers");
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../app");
const { startDb, stopDb, clearDb } = require("./db");
const sellerModel = require("../models/sellerModel");
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");

// ---------------------------------------------------------------------------
describe("Vitrine : validation des paramètres sans base de données", () => {
  const invalid = [
    ["parPage au-delà de 50", "parPage=51"],
    ["page à 0", "page=0"],
    ["page non numérique", "page=abc"],
    ["prix négatif", "minPrice=-5"],
    ["prix décimal", "maxPrice=12.5"],
    ["prix minimum supérieur au maximum", "minPrice=5000&maxPrice=100"],
    ["note hors bornes", "rating=6"],
    ["tri inconnu", "sort=random"],
    ["recherche répétée (tableau)", "q=a&q=b"],
    ["catégorie avec caractères interdits", "category=%24ne"],
    ["recherche trop longue", `q=${"a".repeat(101)}`],
  ];
  for (const [label, query] of invalid) {
    test(`${label} → 400`, async () => {
      const res = await request(app).get(`/api/home/products?${query}`);
      assert.equal(res.status, 400);
      assert.ok(res.body.error);
    });
  }
});

// ---------------------------------------------------------------------------
describe("Vitrine : données réelles (MongoDB en mémoire)", () => {
  let shoes;
  let bags;
  let shop; // vendeur actif avec boutique
  let otherShop;

  const seller = (email, extra = {}) =>
    sellerModel.create({ name: "Vendeur", email, password: "hash", method: "manual", ...extra });

  const activeWithShop = (email, shopName) =>
    seller(email, {
      status: "active",
      shopInfo: { shopName, region: "Lagunes", city: "Abidjan", commune: "Cocody" },
      shopSlug: shopName.toLowerCase().replace(/\s+/g, "-"),
    });

  let counter = 0;
  const product = (owner, category, overrides = {}) => {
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
      ...overrides,
    });
  };

  before(startDb);
  after(stopDb);

  beforeEach(async () => {
    await clearDb();
    shoes = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "https://x/c.png" });
    bags = await categoryModel.create({ name: "Sacs", slug: "sacs", image: "https://x/s.png" });
    shop = await activeWithShop("shop@test.com", "Chez Ami");
    otherShop = await activeWithShop("other@test.com", "Bon Prix");
  });

  test("le prix payé (finalPrice) est calculé par le serveur, à la création et à la modification", async () => {
    const p = await product(shop, shoes, { price: 12990, discount: 10, finalPrice: 1 });
    assert.equal(p.finalPrice, 11691);
    p.discount = 0;
    await p.save();
    assert.equal(p.finalPrice, 12990);
  });

  test("seuls les produits des vendeurs actifs AVEC boutique sont visibles", async () => {
    const visible = await product(shop, shoes);
    await product(await seller("pending@test.com"), shoes);
    await product(await seller("deactive@test.com", { status: "deactive", shopSlug: "suspendu" }), shoes);
    await product(await seller("noshop@test.com", { status: "active" }), shoes);

    const res = await request(app).get("/api/home/products");
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.products[0].slug, visible.slug);

    const sections = await request(app).get("/api/home/sections");
    assert.deepEqual(
      sections.body.latest.map((p) => p.slug),
      [visible.slug]
    );
  });

  test("un vendeur suspendu disparaît immédiatement de la vitrine et de sa fiche produit", async () => {
    const p = await product(shop, shoes);
    assert.equal((await request(app).get(`/api/home/product/${p.slug}`)).status, 200);

    await sellerModel.updateOne({ _id: shop._id }, { status: "deactive" });
    assert.equal((await request(app).get(`/api/home/product/${p.slug}`)).status, 404);
    assert.equal((await request(app).get("/api/home/products")).body.total, 0);
  });

  test("aucune donnée interne : ni publicId Cloudinary, ni email ou statut du vendeur", async () => {
    const p = await product(shop, shoes);
    const res = await request(app).get(`/api/home/product/${p.slug}`);
    const body = JSON.stringify(res.body);
    assert.ok(!body.includes("publicId"));
    assert.ok(!body.includes("shop@test.com"));
    assert.ok(!body.includes("password"));
    assert.deepEqual(res.body.product.shop, { _id: String(shop._id), name: "Chez Ami", slug: "chez-ami" });
    assert.deepEqual(res.body.product.category, { _id: String(shoes._id), name: "Chaussures", slug: "chaussures" });
    assert.equal(res.body.product.description, "Description du produit.");
  });

  test("filtre par catégorie (slug) ; catégorie inconnue → liste vide", async () => {
    await product(shop, shoes);
    await product(shop, bags);
    const res = await request(app).get("/api/home/products?category=sacs");
    assert.equal(res.body.total, 1);
    assert.equal(res.body.products[0].category.slug, "sacs");
    assert.deepEqual(res.body.category, { name: "Sacs", slug: "sacs" });

    const unknown = await request(app).get("/api/home/products?category=inconnue");
    assert.equal(unknown.status, 200);
    assert.equal(unknown.body.total, 0);
  });

  test("recherche sur le nom et la marque, insensible à la casse, caractères spéciaux sans effet", async () => {
    await product(shop, shoes, { name: "Basket Running" });
    await product(shop, shoes, { brand: "Nike" });
    await product(shop, shoes, { name: "Sandale" });

    assert.equal((await request(app).get("/api/home/products?q=basket")).body.total, 1);
    assert.equal((await request(app).get("/api/home/products?q=NIKE")).body.total, 1);
    // « .* » serait « tout » en regex : ici il est cherché littéralement.
    assert.equal((await request(app).get(`/api/home/products?q=${encodeURIComponent(".*")}`)).body.total, 0);
  });

  test("filtre et tri sur le prix PAYÉ (après remise) ; bornes du curseur indépendantes du filtre de prix", async () => {
    await product(shop, shoes, { price: 10000, discount: 50 }); // payé 5000
    await product(shop, shoes, { price: 8000 }); // payé 8000
    await product(otherShop, shoes, { price: 20000 }); // payé 20000

    const filtered = await request(app).get("/api/home/products?minPrice=4000&maxPrice=9000&sort=price-asc");
    assert.deepEqual(
      filtered.body.products.map((p) => p.finalPrice),
      [5000, 8000]
    );
    assert.deepEqual(filtered.body.priceRange, { min: 5000, max: 20000 });

    const desc = await request(app).get("/api/home/products?sort=price-desc");
    assert.deepEqual(
      desc.body.products.map((p) => p.finalPrice),
      [20000, 8000, 5000]
    );
  });

  test("filtre « N étoiles et plus »", async () => {
    await product(shop, shoes, { rating: 4.5 });
    await product(shop, shoes, { rating: 3 });
    await product(shop, shoes);
    const res = await request(app).get("/api/home/products?rating=4");
    assert.equal(res.body.total, 1);
    assert.equal(res.body.products[0].rating, 4.5);
  });

  test("pagination stable : pages disjointes, total exact", async () => {
    for (let i = 0; i < 5; i += 1) await product(shop, shoes);
    const page1 = await request(app).get("/api/home/products?parPage=2&page=1");
    const page3 = await request(app).get("/api/home/products?parPage=2&page=3");
    assert.equal(page1.body.total, 5);
    assert.equal(page1.body.products.length, 2);
    assert.equal(page3.body.products.length, 1);
    const slugs = [...page1.body.products, ...page3.body.products].map((p) => p.slug);
    assert.equal(new Set(slugs).size, 3);
  });

  test("accueil : remisés uniquement avec remise, mieux notés uniquement notés, vedettes uniquement en stock", async () => {
    await product(shop, shoes, { discount: 20 });
    await product(shop, shoes, { rating: 4 });
    await product(shop, shoes, { stock: 0 });

    const { body } = await request(app).get("/api/home/sections");
    assert.equal(body.discounted.length, 1);
    assert.equal(body.discounted[0].discount, 20);
    assert.equal(body.topRated.length, 1);
    assert.equal(body.topRated[0].rating, 4);
    assert.equal(body.featured.length, 2);
    assert.ok(body.featured.every((p) => p.stock > 0));
    assert.equal(body.latest.length, 3);
  });

  test("fiche produit : produits similaires (même catégorie) et autres produits de la boutique", async () => {
    const main = await product(shop, shoes);
    const sameShop = await product(shop, bags);
    const sameCategory = await product(otherShop, shoes);

    const res = await request(app).get(`/api/home/product/${main.slug}`);
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.related.map((p) => p.slug),
      [sameCategory.slug]
    );
    assert.deepEqual(
      res.body.moreFromShop.map((p) => p.slug),
      [sameShop.slug]
    );
  });

  test("fiche produit inconnue ou slug invalide → 404", async () => {
    assert.equal((await request(app).get("/api/home/product/inexistant-12345678")).status, 404);
    assert.equal((await request(app).get("/api/home/product/AVEC%20ESPACES")).status, 404);
  });

  test("catégories : publiques, triées par nom, sans identifiant Cloudinary", async () => {
    await categoryModel.create({ name: "Électronique", slug: "electronique", image: "https://x/e.png", imagePublicId: "categorys/e" });
    const res = await request(app).get("/api/home/categories");
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.categories.map((c) => c.name),
      ["Chaussures", "Électronique", "Sacs"]
    );
    assert.ok(!JSON.stringify(res.body).includes("imagePublicId"));
  });
});
