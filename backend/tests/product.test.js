// Tests des produits vendeur.
// 1. Sans base : session (401), rôle (403), identifiants et validation (400).
// 2. Avec une base MongoDB en mémoire : propriété des produits, images,
//    règles atomiques, et blocage de la suppression d'une catégorie utilisée.
// Cloudinary est simulé : aucun appel réseau, aucune image réelle.
const { asRole, cookieFor, randomId } = require("./helpers");
const { test, describe, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("../utiles/cloudinary");
let uploadCount = 0;
const destroyed = [];
// Simulés AVANT de charger l'application : les contrôleurs récupèrent ces fonctions au chargement.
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
const categoryModel = require("../models/categoryModel");
const productModel = require("../models/productModel");
const reviewModel = require("../models/reviewModel");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

const validFields = (categoryId, overrides = {}) => ({
  name: "Basket Running Pro",
  brand: "Nike",
  categoryId: String(categoryId),
  description: "Chaussure légère pour la course.",
  price: "12990", // 129,90 en centimes
  discount: "10",
  stock: "25",
  ...overrides,
});

// Requête multipart d'ajout de produit avec `imageCount` images PNG.
const addProduct = (cookie, fields, imageCount = 1) => {
  let req = request(app).post("/api/product-add").set("Cookie", cookie);
  for (const [key, value] of Object.entries(fields)) req = req.field(key, value);
  for (let i = 0; i < imageCount; i += 1) {
    req = req.attach("images", PNG, { filename: `photo-${i}.png`, contentType: "image/png" });
  }
  return req;
};

// ---------------------------------------------------------------------------
describe("Produits : contrôles sans base de données", () => {
  test("liste sans être connecté → 401", async () => {
    const res = await request(app).get("/api/products-get");
    assert.equal(res.status, 401);
  });

  test("un admin n'accède pas aux produits vendeur → 403", async () => {
    const res = await request(app).get("/api/products-get").set("Cookie", asRole("admin"));
    assert.equal(res.status, 403);
  });

  test("ajout par un admin → 403", async () => {
    const res = await request(app).post("/api/product-add").set("Cookie", asRole("admin"));
    assert.equal(res.status, 403);
  });

  test("identifiant de produit mal formé → 400", async () => {
    const res = await request(app).get("/api/product-get/abc").set("Cookie", asRole("seller"));
    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Identifiant invalide");
  });

  test("identifiant d'image mal formé → 400", async () => {
    const res = await request(app)
      .delete(`/api/product/${randomId()}/images/abc`)
      .set("Cookie", asRole("seller"));
    assert.equal(res.status, 400);
  });

  const invalidBodies = [
    ["prix à virgule", { price: "12.5" }, /Le prix/],
    ["prix négatif", { price: -100 }, /Le prix/],
    ["prix vide (z.coerce l'aurait transformé en 0)", { price: "" }, /Le prix/],
    ["remise de 95 %", { discount: 95 }, /La remise/],
    ["stock négatif", { stock: -1 }, /Le stock/],
    ["nom manquant", { name: undefined }, /Le nom/],
    ["catégorie mal formée", { categoryId: "abc" }, /Catégorie invalide/],
    ["injection d'opérateur MongoDB", { categoryId: { $ne: null } }, /catégorie/i],
  ];
  for (const [label, override, message] of invalidBodies) {
    test(`modification avec ${label} → 400`, async () => {
      const body = { ...validFields(randomId()), ...override };
      const res = await request(app)
        .put(`/api/product-update/${randomId()}`)
        .set("Cookie", asRole("seller"))
        .send(body);
      assert.equal(res.status, 400);
      assert.match(res.body.error, message);
    });
  }
});

// ---------------------------------------------------------------------------
describe("Produits : avec base de données", () => {
  let sellerA;
  let sellerB;
  let pendingSeller;
  let category;
  let otherCategory;

  const createSeller = async (email, status) =>
    sellerModel.create({
      name: email.split("@")[0],
      email,
      password: await bcrypt.hash("mot-de-passe-test", 4),
      method: "manually",
      status,
    });

  before(startDb);
  after(stopDb);

  beforeEach(async () => {
    await clearDb();
    destroyed.length = 0;
    sellerA = await createSeller("a@example.com", "active");
    sellerB = await createSeller("b@example.com", "active");
    pendingSeller = await createSeller("p@example.com", "pending");
    category = await categoryModel.create({ name: "Chaussures", slug: "chaussures", image: "x" });
    otherCategory = await categoryModel.create({ name: "Sacs", slug: "sacs", image: "y" });
  });

  const createProductOf = async (seller, imageCount = 2, overrides = {}) => {
    const res = await addProduct(cookieFor(seller), validFields(category._id, overrides), imageCount);
    assert.equal(res.status, 201, res.body.error);
    return res.body.product;
  };

  describe("Ajout", () => {
    test("produit valide → 201, montants entiers, propriétaire = vendeur connecté", async () => {
      const res = await addProduct(cookieFor(sellerA), validFields(category._id), 2);
      assert.equal(res.status, 201);
      const { product } = res.body;
      assert.equal(product.price, 12990);
      assert.equal(product.discount, 10);
      assert.equal(product.stock, 25);
      assert.equal(product.sellerId, String(sellerA._id));
      assert.equal(product.categoryId.name, "Chaussures");
      assert.equal(product.images.length, 2);
      assert.match(product.slug, /^basket-running-pro-[0-9a-f]{8}$/);
    });

    test("un sellerId envoyé par le client est ignoré", async () => {
      const fields = { ...validFields(category._id), sellerId: String(sellerB._id) };
      const res = await addProduct(cookieFor(sellerA), fields);
      assert.equal(res.status, 201);
      assert.equal(res.body.product.sellerId, String(sellerA._id));
    });

    test("deux produits du même nom ont des adresses (slug) différentes", async () => {
      const first = await createProductOf(sellerA, 1);
      const second = await createProductOf(sellerB, 1);
      assert.notEqual(first.slug, second.slug);
    });

    test("vendeur en attente de validation → 403", async () => {
      const res = await addProduct(cookieFor(pendingSeller), validFields(category._id));
      assert.equal(res.status, 403);
      assert.equal(await productModel.countDocuments(), 0);
    });

    test("sans image → 400", async () => {
      const res = await addProduct(cookieFor(sellerA), validFields(category._id), 0);
      assert.equal(res.status, 400);
      assert.match(res.body.error, /image/);
    });

    test("7 images → 400, rien n'est envoyé sur Cloudinary", async () => {
      const before = uploadCount;
      const res = await addProduct(cookieFor(sellerA), validFields(category._id), 7);
      assert.equal(res.status, 400);
      assert.match(res.body.error, /6 images maximum/);
      assert.equal(uploadCount, before);
    });

    test("fichier qui n'est pas une image → 400", async () => {
      const res = await request(app)
        .post("/api/product-add")
        .set("Cookie", cookieFor(sellerA))
        .field(validFields(category._id))
        .attach("images", Buffer.from("bonjour"), { filename: "note.txt", contentType: "text/plain" });
      assert.equal(res.status, 400);
      assert.match(res.body.error, /Format d'image non accepté/);
    });

    test("catégorie inexistante → 400, rien n'est envoyé sur Cloudinary", async () => {
      const before = uploadCount;
      const res = await addProduct(cookieFor(sellerA), validFields(randomId()));
      assert.equal(res.status, 400);
      assert.equal(res.body.error, "Catégorie introuvable");
      assert.equal(uploadCount, before);
    });
  });

  describe("Propriété : un vendeur ne voit et ne touche que ses produits", () => {
    test("la liste ne contient que les produits du vendeur connecté", async () => {
      await createProductOf(sellerA);
      await createProductOf(sellerA, 1, { name: "Sac à dos", brand: "Eastpak" });
      await createProductOf(sellerB);

      const resA = await request(app).get("/api/products-get").set("Cookie", cookieFor(sellerA));
      assert.equal(resA.body.totalProduct, 2);
      assert.ok(resA.body.products.every((p) => p.sellerId === String(sellerA._id)));

      const resB = await request(app).get("/api/products-get").set("Cookie", cookieFor(sellerB));
      assert.equal(resB.body.totalProduct, 1);
    });

    test("lecture, modification, images et suppression du produit d'un autre → 404", async () => {
      const product = await createProductOf(sellerA);
      const imageId = product.images[0]._id;
      const asB = cookieFor(sellerB);

      const attempts = [
        request(app).get(`/api/product-get/${product._id}`).set("Cookie", asB),
        request(app)
          .put(`/api/product-update/${product._id}`)
          .set("Cookie", asB)
          .send(validFields(category._id, { name: "Piraté" })),
        request(app).delete(`/api/product/${product._id}`).set("Cookie", asB),
        request(app)
          .post(`/api/product/${product._id}/images`)
          .set("Cookie", asB)
          .attach("images", PNG, { filename: "x.png", contentType: "image/png" }),
        request(app)
          .put(`/api/product/${product._id}/images/${imageId}`)
          .set("Cookie", asB)
          .attach("image", PNG, { filename: "x.png", contentType: "image/png" }),
        request(app).delete(`/api/product/${product._id}/images/${imageId}`).set("Cookie", asB),
      ];
      for (const res of await Promise.all(attempts)) {
        assert.equal(res.status, 404, `${res.req.method} ${res.req.path} → ${res.status}`);
      }

      const intact = await productModel.findById(product._id).lean();
      assert.equal(intact.name, "Basket Running Pro");
      assert.equal(intact.images.length, 2);
      assert.deepEqual(destroyed, []);
    });
  });

  describe("Liste", () => {
    test("recherche sur le nom ou la marque, filtre « en promotion », pagination bornée", async () => {
      await createProductOf(sellerA, 1, { name: "Basket", brand: "Nike", discount: "0" });
      await createProductOf(sellerA, 1, { name: "Sac", brand: "Eastpak", discount: "20" });

      const cookie = cookieFor(sellerA);
      const byBrand = await request(app).get("/api/products-get?searchValue=eastp").set("Cookie", cookie);
      assert.deepEqual(byBrand.body.products.map((p) => p.name), ["Sac"]);

      const discounted = await request(app).get("/api/products-get?discounted=true").set("Cookie", cookie);
      assert.deepEqual(discounted.body.products.map((p) => p.name), ["Sac"]);

      const regex = await request(app).get("/api/products-get?searchValue=.*").set("Cookie", cookie);
      assert.equal(regex.body.totalProduct, 0, "les caractères spéciaux sont recherchés littéralement");

      const huge = await request(app).get("/api/products-get?parPage=100000").set("Cookie", cookie);
      assert.equal(huge.status, 200);
      assert.equal(huge.body.products.length, 2);
    });
  });

  describe("Modification", () => {
    test("renommer garde le même suffixe de slug ; changer de catégorie", async () => {
      const product = await createProductOf(sellerA);
      const res = await request(app)
        .put(`/api/product-update/${product._id}`)
        .set("Cookie", cookieFor(sellerA))
        .send(validFields(otherCategory._id, { name: "Basket Trail", price: 9900 }));
      assert.equal(res.status, 200);
      assert.equal(res.body.product.name, "Basket Trail");
      assert.equal(res.body.product.price, 9900);
      assert.equal(res.body.product.categoryId.name, "Sacs");
      assert.equal(res.body.product.slug.split("-").pop(), product.slug.split("-").pop());
      assert.match(res.body.product.slug, /^basket-trail-/);
    });

    test("catégorie inexistante → 400", async () => {
      const product = await createProductOf(sellerA);
      const res = await request(app)
        .put(`/api/product-update/${product._id}`)
        .set("Cookie", cookieFor(sellerA))
        .send(validFields(randomId()));
      assert.equal(res.status, 400);
    });
  });

  describe("Images", () => {
    const addImages = (seller, productId, count) => {
      let req = request(app).post(`/api/product/${productId}/images`).set("Cookie", cookieFor(seller));
      for (let i = 0; i < count; i += 1) {
        req = req.attach("images", PNG, { filename: `n-${i}.png`, contentType: "image/png" });
      }
      return req;
    };

    test("6 images maximum par produit, ajouts compris", async () => {
      const product = await createProductOf(sellerA, 2);
      const tooMany = await addImages(sellerA, product._id, 5);
      assert.equal(tooMany.status, 400);
      assert.match(tooMany.body.error, /encore 4/);

      const ok = await addImages(sellerA, product._id, 4);
      assert.equal(ok.status, 200);
      assert.equal(ok.body.product.images.length, 6);

      const full = await addImages(sellerA, product._id, 1);
      assert.equal(full.status, 400);
    });

    test("ajouts simultanés : jamais plus de 6 images, les images refusées sont supprimées", async () => {
      const product = await createProductOf(sellerA, 4);
      const results = await Promise.all([
        addImages(sellerA, product._id, 2),
        addImages(sellerA, product._id, 2),
      ]);
      // Une requête réussit. L'autre est refusée : 400 si elle voit déjà 6 images,
      // 409 si les deux sont passées en même temps (ses images sont alors supprimées).
      const statuses = results.map((r) => r.status).sort();
      assert.equal(statuses[0], 200);
      assert.ok([400, 409].includes(statuses[1]), `statuts : ${statuses}`);
      const stored = await productModel.findById(product._id).lean();
      assert.equal(stored.images.length, 6);
      if (statuses[1] === 409) assert.equal(destroyed.length, 2);
    });

    test("remplacer une image supprime l'ancienne de Cloudinary", async () => {
      const product = await createProductOf(sellerA, 2);
      const [first] = product.images;
      const res = await request(app)
        .put(`/api/product/${product._id}/images/${first._id}`)
        .set("Cookie", cookieFor(sellerA))
        .attach("image", PNG, { filename: "new.png", contentType: "image/png" });
      assert.equal(res.status, 200);
      assert.notEqual(res.body.product.images[0].publicId, first.publicId);
      assert.deepEqual(destroyed, [first.publicId]);
    });

    test("supprimer des images, jamais la dernière", async () => {
      const product = await createProductOf(sellerA, 2);
      const [first, second] = product.images;
      const cookie = cookieFor(sellerA);

      const res = await request(app).delete(`/api/product/${product._id}/images/${first._id}`).set("Cookie", cookie);
      assert.equal(res.status, 200);
      assert.equal(res.body.product.images.length, 1);
      assert.deepEqual(destroyed, [first.publicId]);

      const last = await request(app).delete(`/api/product/${product._id}/images/${second._id}`).set("Cookie", cookie);
      assert.equal(last.status, 400);
      assert.match(last.body.error, /au moins une image/);

      const gone = await request(app).delete(`/api/product/${product._id}/images/${first._id}`).set("Cookie", cookie);
      assert.equal(gone.status, 404);
    });
  });

  describe("Suppression", () => {
    test("supprime le produit, toutes ses images et ses avis", async () => {
      const product = await createProductOf(sellerA, 3);
      const other = await createProductOf(sellerA, 1);
      const cookie = cookieFor(sellerA);
      const opinion = { authorName: "Awa", rating: 5, comment: "Très bon produit, merci." };
      await reviewModel.create([
        { ...opinion, productId: product._id, customerId: randomId() },
        { ...opinion, productId: other._id, customerId: randomId() },
      ]);
      const res = await request(app).delete(`/api/product/${product._id}`).set("Cookie", cookie);
      assert.equal(res.status, 200);
      assert.ok(product.images.every((i) => destroyed.includes(i.publicId)));
      assert.equal(await reviewModel.countDocuments({ productId: product._id }), 0);
      assert.equal(await reviewModel.countDocuments({ productId: other._id }), 1);

      const again = await request(app).get(`/api/product-get/${product._id}`).set("Cookie", cookie);
      assert.equal(again.status, 404);
    });
  });

  describe("Catégories utilisées", () => {
    test("une catégorie utilisée par un produit ne peut pas être supprimée → 409", async () => {
      await createProductOf(sellerA, 1);
      const res = await request(app).delete(`/api/category/${category._id}`).set("Cookie", asRole("admin"));
      assert.equal(res.status, 409);
      assert.match(res.body.error, /1 produit/);
      assert.ok(await categoryModel.exists({ _id: category._id }));
    });

    test("une catégorie sans produit peut être supprimée", async () => {
      await createProductOf(sellerA, 1);
      const res = await request(app).delete(`/api/category/${otherCategory._id}`).set("Cookie", asRole("admin"));
      assert.equal(res.status, 200);
    });
  });
});
